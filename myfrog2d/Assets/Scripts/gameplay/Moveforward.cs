using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class Moveforward : MonoBehaviour
{
    public float speed;
    private Vector2 startposition;
    public int direction;
    // Start is called before the first frame update
    void Start()
    {
        startposition = transform.position;
        transform.localScale = new Vector3(direction,1,1);
    }

    // Update is called once per frame
    void Update()
    {
        if (Mathf.Abs(transform.position.x - startposition.x) > 25)
        {
            Destroy(this.gameObject);
        }
        Move();
    }

    private void Move()
    {
        transform.position += transform.right * speed * Time.deltaTime * direction;
    }
}
