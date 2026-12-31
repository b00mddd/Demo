using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class Spawnterrain : MonoBehaviour
{
    public float offsetY;
    public List<GameObject> terrains;
    int lastindex;
  
    private void OnEnable()
    {
        EventHandle.getpointevent += OnGetpointEvent;
    }
    private void Start()
    {
        CheckPosition();
    }
    private void OnDisable()
    {
        EventHandle.getpointevent -= OnGetpointEvent;
    }
    private void CheckPosition()
    {
        if (transform.position.y - Camera.main.transform.position.y < offsetY / 2)
        {
            transform.position = new Vector3(0, Camera.main.transform.position.y + offsetY, 0);
            spawn();
        }
    }
    private void spawn()
    {
        int i = Random.Range(0, terrains.Count);
        while (lastindex == i) 
        {
            i = Random.Range(0, terrains.Count);
        }
        lastindex = i;
        Instantiate(terrains[i],transform.position,Quaternion.identity);
    }

    private void OnGetpointEvent(int obj)
    {
        CheckPosition();
    }
}
