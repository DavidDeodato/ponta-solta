using UnityEditor;
using UnityEngine;

public static class AbajurMenu
{
    [MenuItem("GameObject/Ponta Solta/Abajur articulado", false, 10)]
    private static void Create(MenuCommand command)
    {
        var lamp = new GameObject("Abajur articulado");
        GameObjectUtility.SetParentAndAlign(lamp, command.context as GameObject);
        lamp.AddComponent<Abajur>();
        Undo.RegisterCreatedObjectUndo(lamp, "Criar abajur articulado");
        Selection.activeGameObject = lamp;
    }
}
