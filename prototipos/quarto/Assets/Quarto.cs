using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

public sealed class Quarto : MonoBehaviour
{
    [Serializable] private sealed class MeshPart
    {
        public string shape, color, group;
        public float x, y, z, w, h, d, rx, ry, rz, glow;
    }
    [Serializable] private sealed class Room { public MeshPart[] parts; }

    private readonly Dictionary<string, Material> paints = new Dictionary<string, Material>();
    private readonly Transform[] legs = new Transform[2];
    private readonly Transform[] arms = new Transform[2];
    private Transform player, target;
    private WebCamTexture webcam;
    private Texture portrait;
    private GUIStyle title, label;
    private bool inCall;
    private string cameraMessage = "";
    private bool NearDesk => Vector2.Distance(new Vector2(player.position.x, player.position.z), new Vector2(1.98f,-1.41f)) < 1.12f;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void StartPrototype()
    {
        if (FindAnyObjectByType<Quarto>() == null)
            new GameObject("Ponta Solta").AddComponent<Quarto>();
    }

    private void Awake()
    {
        QualitySettings.shadows = ShadowQuality.All;
        QualitySettings.shadowDistance = 22;
        RenderSettings.ambientMode = AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = Tint("#9ab7be");
        RenderSettings.ambientEquatorColor = Tint("#556964");
        RenderSettings.ambientGroundColor = Tint("#493740");
        foreach (var existing in FindObjectsByType<Camera>(FindObjectsSortMode.None)) existing.enabled = false;
        var view = new GameObject("Câmera do quarto").AddComponent<Camera>();
        view.clearFlags = CameraClearFlags.SolidColor;
        view.backgroundColor = Tint("#122b2c");
        view.orthographic = true;
        view.orthographicSize = Mathf.Max(4.325f, 5.9f / view.aspect);
        view.transform.position = new Vector3(7.9f, 7.15f, 10);
        view.transform.LookAt(new Vector3(-.03f, .91f, -.15f));
        var sun = new GameObject("Luz da janela").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.color = Tint("#ffd3a0");
        sun.intensity = 1.05f;
        sun.shadows = LightShadows.Soft;
        sun.transform.rotation = Quaternion.Euler(49, -36, 0);
        PointLight("Monitor", new Vector3(1.95f,1.64f,-2.28f), "#5ef1db", .85f, 3.2f);

        var room = JsonUtility.FromJson<Room>(Resources.Load<TextAsset>("Room").text);
        var set = new GameObject("Quarto").transform;
        foreach (MeshPart p in room.parts)
        {
            if (p.group == "abajur") continue;
            var shape = p.shape == "sphere" ? PrimitiveType.Sphere : p.shape == "cylinder" ? PrimitiveType.Cylinder : PrimitiveType.Cube;
            var part = Part(set, shape, p.color, p.x,p.y,p.z,p.w,p.h,p.d,p.glow);
            part.localRotation = Quaternion.Euler(p.rx,p.ry,p.rz);
        }
        var lamp = new GameObject("Abajur articulado");
        lamp.transform.SetParent(set, false);
        lamp.transform.localPosition = new Vector3(3.22f,1.033f,-2.70f);
        lamp.AddComponent<Abajur>();
        portrait = Resources.Load<Texture>("Lia");
        player = new GameObject("Candidato").transform;
        player.position = new Vector3(-.6f,0,1.83f);
        MakePlayer();
        target = Part(transform, PrimitiveType.Cylinder, "#ffd292", 1.98f,.025f,-1.16f,.55f,.016f,.55f,.26f);
    }

    private static Color Tint(string value)
    {
        ColorUtility.TryParseHtmlString(value, out Color color);
        return color;
    }

    private static void PointLight(string label, Vector3 position, string color, float intensity, float range)
    {
        var light = new GameObject(label).AddComponent<Light>();
        light.transform.position = position;
        light.type = LightType.Point;
        light.color = Tint(color);
        light.intensity = intensity;
        light.range = range;
    }

    private Transform Part(Transform parent, PrimitiveType type, string color, float x,float y,float z,float w,float h,float d,float glow=0)
    {
        var obj = GameObject.CreatePrimitive(type);
        Destroy(obj.GetComponent<Collider>());
        obj.transform.SetParent(parent, false);
        obj.transform.localPosition = new Vector3(x,y,z);
        obj.transform.localScale = new Vector3(w,type==PrimitiveType.Cylinder?h*.5f:h,d);
        var key = color + ":" + glow;
        if (!paints.TryGetValue(key, out Material paint))
        {
            paint = new Material(Shader.Find("Standard") ?? Shader.Find("Diffuse"));
            paint.color = Tint(color);
            if (glow > 0)
            {
                paint.EnableKeyword("_EMISSION");
                paint.SetColor("_EmissionColor", paint.color * glow);
            }
            paints.Add(key, paint);
        }
        obj.GetComponent<Renderer>().sharedMaterial = paint;
        return obj.transform;
    }

    private void Oval(Transform parent, string color, float x,float y,float z,float w,float h,float d)
    {
        Part(parent,PrimitiveType.Sphere,color,x,y,z,w,h,d);
    }

    private void MakePlayer()
    {
        const string coat = "#cf6445", skin = "#b87954", hair = "#302833";
        Oval(player,coat,0,.79f,0,.46f,.58f,.31f);
        Oval(player,"#e69c63",0,1.006f,-.035f,.32f,.25f,.29f);
        Oval(player,skin,0,1.17f,0,.385f,.393f,.355f);
        Oval(player,hair,0,1.29f,-.047f,.394f,.265f,.38f);
        Oval(player,hair,-.104f,1.292f,.079f,.215f,.106f,.235f);
        Oval(player,skin,0,1.144f,.179f,.070f,.059f,.065f);
        for (int i=0;i<2;i++)
        {
            int side=i==0?-1:1;
            Oval(player,skin,side*.194f,1.145f,-.004f,.066f,.104f,.08f);
            Oval(player,"#231e25",side*.085f,1.178f,.163f,.026f,.034f,.025f);
            legs[i]=Pivot("Perna",side*.112f,.59f);
            Oval(legs[i],"#243e49",0,-.225f,0,.159f,.48f,.175f);
            Oval(legs[i],"#e0bc8e",0,-.476f,.04f,.175f,.105f,.27f);
            arms[i]=Pivot("Braço",side*.267f,.937f);
            Oval(arms[i],coat,0,-.135f,0,.14f,.28f,.157f);
            Oval(arms[i],skin,0,-.274f,0,.115f,.12f,.117f);
        }
    }

    private Transform Pivot(string label, float x, float y)
    {
        var joint = new GameObject(label).transform;
        joint.SetParent(player, false);
        joint.localPosition = new Vector3(x,y,0);
        return joint;
    }

    private static bool Blocked(float x,float z) => x< -4 || x>4.03f || z< -2.98f || z>3.02f
        || (x< -1.84f && z<1.19f && z> -2.23f) || (x>.57f && x<3.59f && z< -1.91f)
        || (x< -2.76f && z>1.21f && z<2.12f) || Vector2.Distance(new Vector2(x,z),new Vector2(3.65f,.85f))<.46f;

    private void Update()
    {
        if (inCall)
        {
            if (Input.GetKeyDown(KeyCode.Escape)) CloseCall();
            return;
        }
        if (NearDesk && Input.GetKeyDown(KeyCode.E)) { OpenCall(); return; }
        float x=(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow)?1:0)-(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow)?1:0);
        float z=(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow)?1:0)-(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow)?1:0);
        Vector3 move=new Vector3(x,0,z).normalized;
        if (move.sqrMagnitude>.01f)
        {
            Vector3 pos=player.position, next=pos+move*2.15f*Time.deltaTime;
            if (!Blocked(next.x,pos.z)) pos.x=next.x;
            if (!Blocked(pos.x,next.z)) pos.z=next.z;
            player.position=pos;
            player.rotation=Quaternion.LookRotation(move);
        }
        float stride = move.sqrMagnitude>.01f?Mathf.Sin(Time.time*13)*26:0;
        for(int i=0;i<2;i++)
        {
            var swing=Quaternion.Euler(stride*(i==0?1:-1),0,0);
            legs[i].localRotation=Quaternion.Slerp(legs[i].localRotation,swing,Time.deltaTime*13);
            arms[i].localRotation=Quaternion.Slerp(arms[i].localRotation,Quaternion.Inverse(swing),Time.deltaTime*13);
        }
        target.localScale=new Vector3(.55f+Mathf.Sin(Time.time*3)*.05f,.008f,.55f+Mathf.Sin(Time.time*3)*.05f);
    }

    private void OpenCall()
    {
        inCall=true;
        cameraMessage="";
        try
        {
            if(WebCamTexture.devices.Length==0) { cameraMessage="Conecte ou libere a webcam para entrar."; return; }
            webcam=new WebCamTexture(WebCamTexture.devices[0].name, 960, 540, 24);
            webcam.Play();
        }
        catch (Exception) { cameraMessage="Não consegui abrir a webcam."; }
    }

    private void CloseCall()
    {
        inCall=false;
        if(webcam!=null) { webcam.Stop(); Destroy(webcam); webcam=null; }
    }

    private void OnDestroy() => CloseCall();

    private void OnGUI()
    {
        if(title==null)
        {
            title=new GUIStyle(GUI.skin.label){fontSize=31,fontStyle=FontStyle.Bold};
            label=new GUIStyle(GUI.skin.label){fontSize=17};
            title.normal.textColor=label.normal.textColor=Tint("#ffe9c7");
        }
        if(!inCall)
        {
            GUI.Label(new Rect(25,14,410,28),"PONTA SOLTA",label);
            GUI.Label(new Rect(25,42,550,50),"Antes da chamada",title);
            GUI.Label(new Rect(24,Screen.height-44,580,36),"WASD ou setas · Vá até o computador",label);
            if(NearDesk && GUI.Button(new Rect(Screen.width/2f-114,Screen.height-64,228,44),"Entrar na entrevista [E]")) OpenCall();
            return;
        }
        GUI.color=Tint("#121c1d");
        GUI.DrawTexture(new Rect(0,0,Screen.width,Screen.height), Texture2D.whiteTexture);
        GUI.color=Color.white;
        GUI.Label(new Rect(26,16,550,55),"Sala de entrevista",title);
        float gap=18, width=(Screen.width-72)/2f, height=Screen.height-190;
        var left=new Rect(27,83,width,height);
        var right=new Rect(27+width+gap,83,width,height);
        GUI.DrawTexture(left,portrait,ScaleMode.ScaleAndCrop);
        if(webcam!=null && webcam.width>16) GUI.DrawTexture(right,webcam,ScaleMode.ScaleAndCrop);
        else GUI.Label(right,string.IsNullOrEmpty(cameraMessage)?"Abrindo a webcam…":cameraMessage,label);
        GUI.Label(new Rect(28,Screen.height-90,Screen.width-55,34),"Lia · Oi! Podemos começar a entrevista?",label);
        if(GUI.Button(new Rect(Screen.width-180,23,150,34),"Voltar ao quarto")) CloseCall();
    }
}
