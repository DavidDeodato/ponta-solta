using System.Collections.Generic;
using UnityEngine;

[ExecuteAlways]
public sealed class Abajur : MonoBehaviour
{
    [SerializeField, Range(-30, 35)] private float inclinacaoDaHaste = -14;
    [SerializeField, Range(-45, 45)] private float inclinacaoDaCupula = 16;
    [SerializeField] private bool luzAcesa = true;
    private Transform model, arm, head;
    private Light bulb;
    private readonly List<Object> generatedAssets = new List<Object>();

    private void OnEnable()
    {
        if (model != null) return;
        model = Joint(transform, "Modelo", Vector3.zero);
        model.gameObject.hideFlags = HideFlags.DontSave;

        var iron = MakeMaterial("#454850", .7f, .42f);
        var brass = MakeMaterial("#d69a53", .67f, .48f);
        var enamel = MakeMaterial("#c45a3e", .24f, .78f);
        var inside = MakeMaterial("#ffe3b1", .05f, .52f);
        var glass = MakeMaterial("#fff0ba", .07f, .65f);
        glass.EnableKeyword("_EMISSION");
        glass.SetColor("_EmissionColor", glass.color * 1.2f);

        Lathe(model,"Base",iron,new [] {
            new Vector2(.00f,0), new Vector2(.161f,0), new Vector2(.177f,.012f),
            new Vector2(.177f,.032f), new Vector2(.163f,.049f), new Vector2(0,.049f)
        });
        Lathe(model,"Aro da base",brass,new [] {
            new Vector2(.149f,.045f), new Vector2(.155f,.052f), new Vector2(.145f,.059f), new Vector2(.135f,.051f)
        });
        arm = Joint(model,"Dobradiça inferior",new Vector3(0,.065f,0));
        Sphere(arm,"Pino inferior",brass,Vector3.zero,new Vector3(.10f,.10f,.10f));
        Rod(arm,"Haste",iron,new Vector3(0,.021f,0),new Vector3(0,.385f,0),.038f);
        Rod(arm,"Reforço",brass,new Vector3(.025f,.032f,0),new Vector3(.025f,.380f,0),.012f);
        head=Joint(arm,"Dobradiça superior",new Vector3(0,.387f,0));
        Sphere(head,"Pino superior",brass,Vector3.zero,new Vector3(.093f,.093f,.093f));
        var cup=Joint(head,"Cúpula",new Vector3(-.10f,-.032f,0));
        Lathe(cup,"Esmalte",enamel,new [] {
            new Vector2(.189f,-.15f), new Vector2(.196f,-.138f), new Vector2(.178f,-.105f),
            new Vector2(.116f,-.025f), new Vector2(.080f,.005f),
            new Vector2(.051f,.016f), new Vector2(0,.016f)
        });
        Lathe(cup,"Revestimento",inside,new [] {
            new Vector2(0,.007f), new Vector2(.043f,.007f), new Vector2(.070f,-.007f),
            new Vector2(.109f,-.043f), new Vector2(.176f,-.128f), new Vector2(.189f,-.15f)
        });
        Lathe(cup,"Aro da cúpula",brass,new [] {
            new Vector2(.182f,-.151f), new Vector2(.193f,-.153f), new Vector2(.197f,-.145f),
            new Vector2(.190f,-.137f), new Vector2(.182f,-.143f), new Vector2(.182f,-.151f)
        });
        Sphere(cup,"Lâmpada",glass,new Vector3(0,-.095f,0),new Vector3(.102f,.124f,.102f));
        bulb=Joint(cup,"Luz",new Vector3(0,-.177f,0)).gameObject.AddComponent<Light>();
        bulb.type=LightType.Point;
        bulb.color=ColorHtml("#ffbb75");
        bulb.intensity=1.45f;
        bulb.range=3;
        ApplyPose();
    }

    private void Update() => ApplyPose();

    private void OnDisable()
    {
        if (model != null) Release(model.gameObject);
        foreach (var asset in generatedAssets) Release(asset);
        generatedAssets.Clear();
        model = arm = head = null;
        bulb = null;
    }

    private static void Release(Object item)
    {
        if (Application.isPlaying) Destroy(item);
        else DestroyImmediate(item);
    }

    private void ApplyPose()
    {
        if (arm == null || head == null || bulb == null) return;
        arm.localRotation=Quaternion.Euler(0,0,inclinacaoDaHaste);
        head.localRotation=Quaternion.Euler(0,0,inclinacaoDaCupula);
        bulb.enabled=luzAcesa;
    }

    private static Color ColorHtml(string hex)
    {
        ColorUtility.TryParseHtmlString(hex,out Color color);
        return color;
    }

    private Material MakeMaterial(string hex, float metal, float smooth)
    {
        var m=new Material(Shader.Find("Standard") ?? Shader.Find("Diffuse"));
        m.hideFlags=HideFlags.DontSave;
        m.color=ColorHtml(hex);
        m.SetFloat("_Metallic",metal);
        m.SetFloat("_Glossiness",smooth);
        generatedAssets.Add(m);
        return m;
    }

    private static Transform Joint(Transform parent, string label, Vector3 position)
    {
        var t=new GameObject(label).transform;
        t.SetParent(parent,false);
        t.localPosition=position;
        return t;
    }

    private static Transform Primitive(Transform parent, string label, PrimitiveType type, Material material)
    {
        var part=GameObject.CreatePrimitive(type);
        part.name=label;
        var collider=part.GetComponent<Collider>();
        if (Application.isPlaying) Destroy(collider); else DestroyImmediate(collider);
        part.transform.SetParent(parent,false);
        part.GetComponent<MeshRenderer>().sharedMaterial=material;
        return part.transform;
    }

    private static void Sphere(Transform p,string label,Material m,Vector3 position,Vector3 scale)
    {
        var shape=Primitive(p,label,PrimitiveType.Sphere,m);
        shape.localPosition=position;
        shape.localScale=scale;
    }

    private static void Rod(Transform p,string label,Material m,Vector3 start,Vector3 end,float diameter)
    {
        var shape=Primitive(p,label,PrimitiveType.Cylinder,m);
        var span=end-start;
        shape.localPosition=(start+end)/2;
        shape.localRotation=Quaternion.FromToRotation(Vector3.up,span.normalized);
        shape.localScale=new Vector3(diameter,span.magnitude/2,diameter);
    }

    private void Lathe(Transform p,string label,Material material,Vector2[] profile)
    {
        const int rings=48;
        int stride=profile.Length;
        var vertices=new Vector3[rings*stride];
        var triangles=new int[rings*(stride-1)*6];
        int cursor=0;
        for(int ring=0;ring<rings;ring++)
        {
            float angle=ring*Mathf.PI*2/rings;
            int next=(ring+1)%rings;
            for(int i=0;i<stride;i++)
            {
                int a=ring*stride+i;
                vertices[a]=new Vector3(Mathf.Cos(angle)*profile[i].x,profile[i].y,Mathf.Sin(angle)*profile[i].x);
                if(i==stride-1) continue;
                int b=next*stride+i;
                triangles[cursor++]=a; triangles[cursor++]=a+1; triangles[cursor++]=b;
                triangles[cursor++]=a+1; triangles[cursor++]=b+1; triangles[cursor++]=b;
            }
        }
        var mesh=new Mesh {name=label,vertices=vertices,triangles=triangles,hideFlags=HideFlags.DontSave};
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();
        generatedAssets.Add(mesh);
        var part=Joint(p,label,Vector3.zero).gameObject;
        part.AddComponent<MeshFilter>().sharedMesh=mesh;
        part.AddComponent<MeshRenderer>().sharedMaterial=material;
    }
}
