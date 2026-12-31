using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class Spawner : MonoBehaviour
{
    public List<GameObject> spawngameobject;
    public int direction;
    // Start is called before the first frame update
    void Start()
    {
        InvokeRepeating(nameof(spawn), 0.2f, Random.Range(5f, 7f));
    }

    // Update is called once per frame
    void Update()
    {
        
    }

    private void spawn()
    {
        int i = Random.Range(0, spawngameobject.Count);
        var car = Instantiate(spawngameobject[i],transform.position,Quaternion.identity,transform);

        car.GetComponent<Moveforward>().direction = direction;
    }
}
