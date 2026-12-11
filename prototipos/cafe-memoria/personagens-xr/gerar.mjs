import {readFileSync,writeFileSync} from "node:fs";
import {gzipSync,gunzipSync} from "node:zlib";
import {runInNewContext} from "node:vm";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {calcularPesos} from "../personagens-animados.js";

const cafe=new URL("../",import.meta.url);
const pasta=new URL("personagens-xr/",cafe);
const arrayBytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const hash=b=>createHash("sha256").update(b).digest("hex");
const resultado=[];
for(const nome of ["protagonista","leitora","cliente","barista"]){
  const janela={};
  const origem=readFileSync(new URL("personagens/"+nome+".js",cafe));
  runInNewContext(origem.toString("utf8"),{window:janela,atob});
  const dados=janela.PersonagemCafe??janela.PersonagensCafe[nome];
  const n=dados.positions.length/3;
  const ossos=calcularPesos(dados.positions);
  const atributos=[dados.positions,dados.normals,dados.uvs,dados.indices,ossos.index,ossos.weights];
  const header=Buffer.alloc(12);
  header.writeUInt32LE(0x31535850);header.writeUInt32LE(n,4);header.writeUInt32LE(dados.indices.length,8);
  const bruto=Buffer.concat([header,...atributos.map(arrayBytes)]);
  const gz=gzipSync(bruto,{level:9});
  const caminho=ext=>new URL(nome+ext,pasta);
  writeFileSync(caminho(".malha.gz"),gz);
  const gravado=gunzipSync(readFileSync(caminho(".malha.gz")));
  let pos=header.length;
  for(const a of atributos){
    assert.ok(gravado.subarray(pos,pos+a.byteLength).equals(arrayBytes(a)),nome);
    pos+=a.byteLength;
  }
  const imagem=chave=>Buffer.from(dados[chave].split(",")[1],"base64");
  const normal=imagem("normalMap"),rugosidade=imagem("metallicRoughness");
  writeFileSync(caminho(".normal.png"),normal);writeFileSync(caminho(".rugosidade.jpg"),rugosidade);
  const res=spawnSync("python",["-c",[
    "import io,sys",
    "from PIL import Image",
    "im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB')",
    "im.thumbnail((2048,2048),Image.Resampling.LANCZOS)",
    "im.save(sys.argv[1],'JPEG',quality=95,subsampling=0,optimize=True)",
  ].join("\n"),fileURLToPath(caminho(".cor.jpg"))],{input:imagem("baseColor")});
  if(res.status!==0)throw Error(res.stderr?.toString()||res.error);
  const cor=readFileSync(caminho(".cor.jpg"));
  resultado.push({nome,vertices:n,triangulos:dados.indices.length/3,originalBytes:origem.length,
    pacoteBytes:gz.length+normal.length+rugosidade.length+cor.length,sha256MalhaRig:hash(bruto),
    geometriaEPesosIdenticos:true,mapasNormaisERugosidadeIdenticos:true});
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(resultado,null,2)+"\n");
console.table(resultado.map(({nome,vertices,originalBytes,pacoteBytes})=>({nome,vertices,originalBytes,pacoteBytes})));
