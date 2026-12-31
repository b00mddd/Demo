using System.Collections;
using System.Collections.Generic;
using Unity.VisualScripting;
using UnityEngine;

public class CameraContral : MonoBehaviour
{
    public Transform frog;
    public float offsety;
    public float zoombase;
    private float ratio;
    private void Start()
    {
        ratio = (float)Screen.height / (float)Screen.width;
        //Debug.Log(ratio);
        Camera.main.orthographicSize = zoombase*ratio * 0.5f;
    }
    private void LateUpdate()
    {
        transform.position = new Vector3(transform.position.x,frog.position.y+offsety*ratio,transform.position.z);
    }
}
