"""Gera a malha da mão direita (Téo) com esqueleto no padrão de juntas do WebXR Hand.

Pipeline:
  1. esqueleto anatômico (25 juntas WebXR, metros, mão direita, palma para baixo,
     dedos para -Z, dorso para +Y, polegar em -X)
  2. superfície implícita (SDF): palma + eminências + dedos (cápsulas elípticas)
     unidos suavemente à palma, mas separados entre si; antebraço curto
  3. marching cubes (skimage) -> suavização de Taubin
  4. (opcional) decimação no Blender headless -> visual low-poly do jogo
  5. pesos de pele por região (dedo/palma) + cores por vértice (dorso, palma, unha)
  6. exporta ../mao-direita.json  (o JS espelha para a esquerda)

uso: python gerar_mao.py [--sem-blender] [--alvo 2600]
"""
from __future__ import annotations

import json
import math
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
from skimage import measure

AQUI = Path(__file__).resolve().parent
SAIDA = AQUI.parent / "mao-direita.json"
TMP = AQUI / "tmp"
TMP.mkdir(exist_ok=True)

# ------------------------------------------------------------------ esqueleto
DEDOS = ["thumb", "index-finger", "middle-finger", "ring-finger", "pinky-finger"]
NOMES_DEDO = ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"]
NOMES_POLEGAR = ["metacarpal", "phalanx-proximal", "phalanx-distal", "tip"]


def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def cadeia(base, mcp, dir_yaw, comps, flex):
    """base do metacarpo, articulação MCP, direção (yaw) e comprimentos das falanges; flex leve por junta."""
    pts = [np.array(base, float), np.array(mcp, float)]
    d = rot_y(dir_yaw) @ np.array([0, 0, -1.0])
    ang = 0.0
    for L, f in zip(comps, flex):
        ang += f
        dd = rot_x(-ang) @ d  # flexão para a palma (-Y)
        dd = dd / np.linalg.norm(dd)
        pts.append(pts[-1] + dd * L)
    return pts


J = {"wrist": np.zeros(3)}
# (base metacarpo, MCP, yaw, [prox, inter, dist], flex por junta, raio prox, raio ponta)
DEF = {
    "index-finger": ([-0.011, 0.001, -0.022], [-0.024, 0.000, -0.091], math.radians(6), [0.041, 0.024, 0.021], [0.10, 0.12, 0.08], 0.0098, 0.0078),
    "middle-finger": ([-0.002, 0.002, -0.024], [-0.0045, 0.001, -0.095], math.radians(1), [0.046, 0.028, 0.022], [0.10, 0.12, 0.08], 0.0102, 0.0080),
    "ring-finger": ([0.007, 0.001, -0.022], [0.0145, 0.000, -0.090], math.radians(-5), [0.042, 0.027, 0.021], [0.11, 0.13, 0.08], 0.0095, 0.0074),
    "pinky-finger": ([0.015, -0.001, -0.019], [0.0315, -0.003, -0.081], math.radians(-12), [0.032, 0.020, 0.019], [0.13, 0.14, 0.09], 0.0082, 0.0064),
}
RAIOS = {}
for dedo, (b, m, yaw, comps, flex, r0, r1) in DEF.items():
    p = cadeia(b, m, yaw, comps, flex)
    for nome, q in zip(NOMES_DEDO, p):
        J[f"{dedo}-{nome}"] = q
    RAIOS[dedo] = (r0, r1)

# polegar: sai da base da palma, aberto ~40° e rodado
th = [np.array([-0.019, -0.006, -0.012]), np.array([-0.043, -0.016, -0.046]),
      np.array([-0.057, -0.021, -0.076]), np.array([-0.066, -0.022, -0.101])]
for nome, q in zip(NOMES_POLEGAR, th):
    J[f"thumb-{nome}"] = q
RAIOS["thumb"] = (0.0118, 0.0088)

ORDEM = ["wrist"]
PAI = {"wrist": None}
for dedo in DEDOS:
    nomes = NOMES_POLEGAR if dedo == "thumb" else NOMES_DEDO
    ant = "wrist"
    for n in nomes:
        k = f"{dedo}-{n}"
        ORDEM.append(k)
        PAI[k] = ant
        ant = k
FILHO = {}
for k, p in PAI.items():
    if p and p not in FILHO:
        FILHO[p] = k


def quadro(nome):
    """Base WebXR: -Z ao longo do osso (para o filho), +Y = dorso. Retorna matriz 3x3 (colunas X,Y,Z)."""
    if nome == "wrist":
        z = -(J["middle-finger-phalanx-proximal"] - J["wrist"])
        dorso = np.array([0, 1.0, 0])
    else:
        filho = FILHO.get(nome)
        a = J[nome]
        b = J[filho] if filho else a + (a - J[PAI[nome]])
        z = -(b - a)
        dorso = np.array([-0.55, 0.85, 0.0]) if nome.startswith("thumb") else np.array([0, 1.0, 0])
        if nome.startswith("thumb") and "metacarpal" not in nome:
            dorso = np.array([-0.75, 0.66, 0.0])
    z = z / np.linalg.norm(z)
    y = dorso - z * dorso.dot(z)
    y /= np.linalg.norm(y)
    x = np.cross(y, z)
    return np.stack([x, y, z], 1)


def quat(m):
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t + 1) * 2
        return [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]
    i = int(np.argmax(np.diag(m)))
    if i == 0:
        s = math.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        return [0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    if i == 1:
        s = math.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        return [(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    s = math.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
    return [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s]


# ------------------------------------------------------------------ SDF
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def cap_eliptica(P, a, b, ra, rb, achat=0.86, dorso=np.array([0, 1.0, 0])):
    """Cápsula com raio variando de ra a rb e seção achatada no eixo do dorso."""
    ab = b - a
    L2 = ab.dot(ab)
    t = np.clip(((P - a) @ ab) / L2, 0, 1)
    c = a + t[..., None] * ab
    v = P - c
    z = ab / math.sqrt(L2)
    y = dorso - z * dorso.dot(z)
    y /= np.linalg.norm(y)
    vy = v @ y
    v2 = v - vy[..., None] * y
    d = np.sqrt((v2 ** 2).sum(-1) + (vy / achat) ** 2) * (0.5 + 0.5 * achat)
    return d - (ra + (rb - ra) * t)


def elipsoide(P, c, r):
    q = (P - c) / r
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / r, axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def caixa_arred(P, c, h, r):
    q = np.abs(P - c) - h
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def sdf(P):
    # palma: caixa arredondada um pouco trapezoidal (mais larga nos nós)
    zc = P[..., 2]
    larg = np.interp(-zc, [0.0, 0.03, 0.085], [0.026, 0.033, 0.039])
    q = P - np.array([0.002, -0.002, -0.050])
    hx = larg
    d_palma = np.linalg.norm(np.stack([np.maximum(np.abs(q[..., 0]) - hx + 0.010, 0),
                                       np.maximum(np.abs(q[..., 1]) - 0.0045, 0),
                                       np.maximum(np.abs(q[..., 2]) - 0.040, 0)], -1), axis=-1) - 0.0105
    # eminência tenar (base do polegar) e hipotenar, e almofadas sob os nós
    d_tenar = elipsoide(P, np.array([-0.024, -0.012, -0.030]), np.array([0.019, 0.012, 0.026]))
    d_hipo = elipsoide(P, np.array([0.027, -0.010, -0.040]), np.array([0.013, 0.010, 0.030]))
    d_almof = elipsoide(P, np.array([0.004, -0.009, -0.083]), np.array([0.037, 0.0085, 0.013]))
    palma = smin(d_palma, d_tenar, 0.010)
    palma = smin(palma, d_hipo, 0.008)
    palma = smin(palma, d_almof, 0.008)
    # pulso/antebraço curto (some dentro da manga)
    d_pulso = cap_eliptica(P, np.array([0.003, -0.002, -0.006]), np.array([0.004, -0.002, 0.075]), 0.0245, 0.0275, achat=0.72)
    palma = smin(palma, d_pulso, 0.014)
    # nós dos dedos (relevo no dorso)
    for dedo in ["index-finger", "middle-finger", "ring-finger", "pinky-finger"]:
        m = J[f"{dedo}-phalanx-proximal"]
        palma = smin(palma, elipsoide(P, m + np.array([0, 0.0045, 0.002]), np.array([0.0085, 0.0062, 0.009])), 0.006)
    # membrana entre os dedos: une dedos vizinhos só perto dos nós (k some ~2 cm depois da linha dos nós)
    alem = -P[..., 2] - 0.088
    kweb = 0.0075 * np.clip(1 - alem / 0.022, 0, 1) + 1e-5
    dedos_un, polegar = None, None
    for i, dedo in enumerate(DEDOS):
        r0, r1 = RAIOS[dedo]
        if dedo == "thumb":
            segs = [("thumb-metacarpal", "thumb-phalanx-proximal"), ("thumb-phalanx-proximal", "thumb-phalanx-distal"), ("thumb-phalanx-distal", "thumb-tip")]
            dorso = np.array([-0.75, 0.66, 0.0])
        else:
            segs = [(f"{dedo}-phalanx-proximal", f"{dedo}-phalanx-intermediate"), (f"{dedo}-phalanx-intermediate", f"{dedo}-phalanx-distal"), (f"{dedo}-phalanx-distal", f"{dedo}-tip")]
            dorso = np.array([0, 1.0, 0])
        comp = sum(np.linalg.norm(J[b] - J[a]) for a, b in segs)
        acc, d_dedo = 0.0, None
        for a, b in segs:
            pa, pb = J[a].copy(), J[b].copy()
            la = np.linalg.norm(pb - pa)
            ra = r0 + (r1 - r0) * acc / comp
            rb = r0 + (r1 - r0) * (acc + la) / comp
            if b.endswith("tip"):
                pb = pb - (pb - pa) / la * rb * 0.9  # ponta arredondada termina no tip
            d = cap_eliptica(P, pa, pb, ra, rb, 0.84 if dedo != "thumb" else 0.88, dorso)
            # leve estreitamento entre articulações (falange "cintura")
            d_dedo = d if d_dedo is None else smin(d_dedo, d, 0.003)
            acc += la
        if dedo == "thumb":
            polegar = d_dedo
        else:
            dedos_un = d_dedo if dedos_un is None else smin(dedos_un, d_dedo, kweb)
    total = smin(palma, dedos_un, 0.009)
    total = np.minimum(total, smin(palma, polegar, 0.016))
    return total


# ------------------------------------------------------------------ malha
def malha(res=0.0011):
    lo = np.array([-0.085, -0.04, -0.215])
    hi = np.array([0.058, 0.032, 0.078])
    n = np.ceil((hi - lo) / res).astype(int) + 1
    xs = [np.linspace(lo[i], lo[i] + res * (n[i] - 1), n[i]) for i in range(3)]
    X, Y, Z = np.meshgrid(*xs, indexing="ij")
    P = np.stack([X, Y, Z], -1)
    vol = np.empty(P.shape[:-1], np.float32)
    for i in range(0, n[0], 16):
        vol[i:i + 16] = sdf(P[i:i + 16])
    v, f, _, _ = measure.marching_cubes(vol, 0.0, spacing=(res, res, res))
    v += lo
    return v, f[:, ::-1].copy()


def taubin(v, f, it=12, lam=0.5, mu=-0.53):
    n = len(v)
    import scipy.sparse as sp
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    A.data[:] = 1
    deg = np.asarray(A.sum(1)).ravel()
    for _ in range(it):
        for k in (lam, mu):
            v = v + k * (A @ v / deg[:, None] - v)
    return v


def salvar_obj(p, v, f):
    with open(p, "w") as fh:
        for a in v:
            fh.write(f"v {a[0]:.6f} {a[1]:.6f} {a[2]:.6f}\n")
        for t in f + 1:
            fh.write(f"f {t[0]} {t[1]} {t[2]}\n")


def ler_obj(p):
    v, f = [], []
    for ln in open(p):
        s = ln.split()
        if not s:
            continue
        if s[0] == "v":
            v.append([float(x) for x in s[1:4]])
        elif s[0] == "f":
            idx = [int(x.split("/")[0]) - 1 for x in s[1:]]
            for k in range(1, len(idx) - 1):
                f.append([idx[0], idx[k], idx[k + 1]])
    return np.array(v), np.array(f)


BLENDER = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WindowsApps" / "blender-launcher.exe"
BL_SCRIPT = r'''
import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]
src, dst, alvo = a[0], a[1], int(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=src, forward_axis="NEGATIVE_Z", up_axis="Y")
ob = bpy.context.selected_objects[0]
bpy.context.view_layer.objects.active = ob
n = len(ob.data.polygons)
m = ob.modifiers.new("d", "DECIMATE")
m.ratio = min(1.0, alvo / n)
m.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="d")
bpy.ops.wm.obj_export(filepath=dst, export_selected_objects=True, export_materials=False,
                      export_normals=False, export_uv=False, forward_axis="NEGATIVE_Z", up_axis="Y")
open(dst + ".ok", "w").write(str(len(ob.data.polygons)))
'''


def decimar(v, f, alvo):
    src, dst = TMP / "alta.obj", TMP / "baixa.obj"
    salvar_obj(src, v, f)
    for p in (dst, Path(str(dst) + ".ok")):
        if p.exists():
            p.unlink()
    scr = TMP / "bl_decimar.py"
    scr.write_text(BL_SCRIPT)
    subprocess.run([str(BLENDER), "-b", "--factory-startup", "--log-file", str(TMP / "blender.log"),
                    "--python-exit-code", "3", "--python", str(scr), "--", str(src), str(dst), str(alvo)], timeout=600)
    if not Path(str(dst) + ".ok").exists():
        raise RuntimeError("Blender não decimou; ver " + str(TMP / "blender.log"))
    return ler_obj(dst)


# ------------------------------------------------------------------ pesos e cores
def segmentos():
    """ossos = (junta, filho) para todas as juntas com filho."""
    return [(k, FILHO[k]) for k in ORDEM if k in FILHO]


def dist_seg(P, a, b):
    ab = b - a
    t = np.clip(((P - a) @ ab) / ab.dot(ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t


def pesos(v):
    idx = {k: i for i, k in enumerate(ORDEM)}
    segs = segmentos()
    D = np.stack([dist_seg(v, J[a], J[b])[0] for a, b in segs], 1)
    T = np.stack([dist_seg(v, J[a], J[b])[1] for a, b in segs], 1)
    # região: qual dedo (pelo segmento de falange mais próximo) ou palma
    dedo_de = []
    for a, _ in segs:
        d = a.split("-")[0] if a != "wrist" else "wrist"
        d = next((x for x in DEDOS if a.startswith(x)), "wrist")
        dedo_de.append(d)
    dedo_de = np.array(dedo_de)
    ehfal = np.array([("phalanx" in a) or (a == "thumb-metacarpal") for a, _ in segs])
    fal = np.where(ehfal[None, :], D, np.inf)
    jf = fal.argmin(1)
    # distância à palma (segmentos metacarpo + punho)
    pal = np.where(~ehfal[None, :], D, np.inf).min(1)
    # vértice é "do dedo" se está além do nó (projeção) — usa SDF: mais perto de falange que da palma
    no_dedo = fal.min(1) < pal * 0.92
    W = np.zeros((len(v), len(ORDEM)))
    pal_idx = [j for j in range(len(segs)) if not ehfal[j]]
    # 1º segmento de cada dedo (a "faixa" que nasce da palma)
    prim = {d: next(j for j, (a, b) in enumerate(segs) if dedo_de[j] == d and ehfal[j]) for d in DEDOS}

    def t_livre(P, a, b):
        ab = J[b] - J[a]
        t = (P - J[a]) @ ab / ab.dot(ab)
        lat = np.linalg.norm(P - (J[a] + t * ab))
        return t, lat

    def palma_w(i):
        d = D[i, pal_idx]
        w = 1.0 / (d + 0.004) ** 3
        out = np.zeros(len(ORDEM))
        for c, ww in zip(pal_idx, w):
            out[idx[segs[c][0]]] += ww
        return out / out.sum()

    R = 0.3  # meia-largura da transição, em fração do segmento
    for i in range(len(v)):
        if no_dedo[i]:
            s = jf[i]
            a, b = segs[s]
            t, _ = t_livre(v[i], a, b)
            pai_share = np.clip((R - t) / (2 * R), 0, 1)
            filho_share = np.clip((t - (1 - R)) / (2 * R), 0, 1) if b in FILHO else 0.0
            w = np.zeros(len(ORDEM))
            w[idx[a]] = 1 - pai_share - filho_share
            if s == prim[dedo_de[s]]:
                w += pai_share * palma_w(i) if PAI[a] == "wrist" else 0
                if PAI[a] != "wrist":
                    w[idx[PAI[a]]] += pai_share
            else:
                w[idx[PAI[a]]] += pai_share
            if filho_share:
                w[idx[b]] += filho_share
            W[i] = w
        else:
            w = palma_w(i)
            # vértices da palma logo atrás do nó acompanham um pouco o dedo (sem degrau)
            melhor = None
            for d in DEDOS:
                a, b = segs[prim[d]]
                t, lat = t_livre(v[i], a, b)
                r = RAIOS[d][0] * (1.9 if d != "thumb" else 2.3)
                if -R < t < R and lat < r and (melhor is None or lat < melhor[2]):
                    melhor = (a, t, lat)
            if melhor:
                a, t, _ = melhor
                share = np.clip((t + R) / (2 * R), 0, 1)
                w = w * (1 - share)
                w[idx[a]] += share
            W[i] = w
    W /= W.sum(1, keepdims=True)
    # top-4
    top = np.argsort(-W, 1)[:, :4]
    tw = np.take_along_axis(W, top, 1)
    tw /= tw.sum(1, keepdims=True)
    return top.astype(np.int32), tw.astype(np.float32)


def cores(v, f):
    """dorso = tom de pele; palma mais clara; unhas rosadas; manga não (é malha separada no JS)."""
    pele = np.array([0.70, 0.45, 0.33])
    palma = np.array([0.82, 0.58, 0.47])
    unha = np.array([0.90, 0.72, 0.66])
    # normal por vértice para decidir dorso/palma localmente
    nrm = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(nrm, f[:, k], fn)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    C = np.tile(pele, (len(v), 1))
    up = nrm[:, 1]
    C = C * (up[:, None] > -0.15) + palma * (up[:, None] <= -0.15)
    # transição suave
    k = np.clip((-up - 0.0) / 0.35, 0, 1)[:, None]
    C = pele * (1 - k) + palma * k
    for dedo in DEDOS:
        tip, dist = J[f"{dedo}-tip"], J[f"{dedo}-phalanx-distal"]
        ax = tip - dist
        L = np.linalg.norm(ax)
        ax /= L
        t = (v - dist) @ ax / L
        dorso = np.array([-0.75, 0.66, 0]) if dedo == "thumb" else np.array([0, 1.0, 0])
        dorso = dorso - ax * dorso.dot(ax)
        dorso /= np.linalg.norm(dorso)
        lado = (v - dist) - ((v - dist) @ ax)[:, None] * ax
        alt = lado @ dorso
        larg = np.linalg.norm(lado - alt[:, None] * dorso, axis=1)
        r = RAIOS[dedo][1]
        mask = (t > 0.30) & (t < 1.05) & (alt > r * 0.25) & (larg < r * 0.78) & (nrm @ dorso > 0.45)
        C[mask] = unha
    return C


def main():
    alvo = int(sys.argv[sys.argv.index("--alvo") + 1]) if "--alvo" in sys.argv else 2600
    v, f = malha()
    print("marching cubes:", len(v), "vértices", len(f), "tri")
    v = taubin(v, f)
    if "--sem-blender" not in sys.argv and BLENDER.exists():
        v, f = decimar(v, f, alvo)
        print("decimado:", len(v), "vértices", len(f), "tri")
    si, sw = pesos(v)
    C = cores(v, f)
    ossos = []
    for k in ORDEM:
        ossos.append({"nome": k, "pai": PAI[k], "pos": [round(x, 6) for x in J[k].tolist()],
                      "rot": [round(x, 6) for x in quat(quadro(k))]})
    out = {
        "versao": 1, "lado": "right", "unidade": "m",
        "convencao": "WebXR Hand: -Z ao longo do osso, +Y dorso; mão direita; palma para -Y",
        "ossos": ossos,
        "pos": np.round(v, 5).ravel().tolist(),
        "cor": np.round(C, 3).ravel().tolist(),
        "ind": f.ravel().astype(int).tolist(),
        "skinIndex": si.ravel().tolist(),
        "skinWeight": np.round(sw, 4).ravel().tolist(),
    }
    SAIDA.write_text(json.dumps(out, separators=(",", ":")))
    print("ok", SAIDA, SAIDA.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
