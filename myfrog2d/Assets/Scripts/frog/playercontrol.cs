using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.InputSystem;

public class playercontrol : MonoBehaviour
{
    private enum Direction{
        Up, Left, Right
    }
    private Direction dir;
    private Rigidbody2D rb;
    private Animator animator;
    private SpriteRenderer spriteRenderer;
    private BoxCollider2D boxCollider;
    [Header("Jump")]
    public float JumpDistance;
    [Header("Score")]
    public int score;
    public int totalscore=0;
    private float MoveDistance;
    private bool ButtonHeld;
    private Vector2 Destination;
    private Vector2 TouchPosition;
    private bool IsJump = false;
    private bool Canjump;
    private bool Isdead;
    private RaycastHit2D[] hits = new RaycastHit2D[2];
    private PlayerInput playerInput;

    // Start is called before the first frame update
    private void Awake()
    {
        rb = GetComponent<Rigidbody2D>();
        animator = GetComponent<Animator>();
        spriteRenderer = GetComponent<SpriteRenderer>();
        playerInput = GetComponent<PlayerInput>();
        boxCollider = GetComponent<BoxCollider2D>();
    }
    private void Update()
    {
        if (Isdead)
        {
            DisableInput();
            return;
        }
        if (Canjump) 
        {
            TriggerJump();
        }


    }
    private void FixedUpdate()
    {
        if(IsJump)
            rb.position = Vector2.Lerp(transform.position,Destination,0.134f);
    }

    private void OnTriggerStay2D(Collider2D other)
    {
        if (other.CompareTag("water") && !IsJump)
        {
            Physics2D.RaycastNonAlloc(transform.position+Vector3.up*0.1f,Vector2.zero, hits);

            bool inwater = true;
            foreach(var hit in hits)
            {
                if(hit.collider == null)
                    continue;
                if (hit.collider.CompareTag("wood"))
                {
                    transform.parent = hit.collider.transform;
                    inwater = false;
                }
            }
            // gameover
            if (!IsJump && inwater)
            {
                Isdead= true;
            }
        }

        if (other.CompareTag("Border")|| other.CompareTag("Car"))
        {
            Isdead = true;
        }
        if (!IsJump&& other.CompareTag("Fence"))
        {
            Isdead = true;
        }

        if (Isdead)
        {
            EventHandle.callGameOverEvent();
            boxCollider.enabled = false;
        }
       
    }

   
    public void jump(InputAction.CallbackContext callback)
    {
        if(callback.phase == InputActionPhase.Performed&&IsJump==false)
        {
            MoveDistance = JumpDistance;
            //Debug.Log("JUMP!" + callback);
            Canjump = true;
        }
        if (callback.performed && IsJump == false && dir == Direction.Up)
        {
            totalscore += score;
        }
    }

    public void longJump(InputAction.CallbackContext callback) 
    {
        if (callback.performed&&!IsJump)
        {
            MoveDistance = JumpDistance*2;
            ButtonHeld = true;
        }
        if (callback.canceled&&ButtonHeld&&!IsJump)
        {
            if (dir == Direction.Up)
            {
                totalscore += 2 * score;
            }
            //Debug.Log("Long JUMP!" + callback);
            ButtonHeld = false;
            Canjump= true;
        }
    }

    public void GetTouchPosition(InputAction.CallbackContext callback)
    {
        if (callback.performed)
        {
            TouchPosition = Camera.main.ScreenToWorldPoint(callback.ReadValue<Vector2>());
            var offset = ((Vector3)TouchPosition - transform.position).normalized;
            if (MathF.Abs(offset.x) < 0.7f)
            {
                dir = Direction.Up;
            }
            else if (offset.x < 0)
            {
                dir = Direction.Left;
            }
            else if(offset.x > 0)
            {
                dir = Direction.Right;
            }

        }
       
    }

    /// <summary>
    /// 触发执行跳跃方法
    /// </summary>
    private void TriggerJump()
    {
        Canjump = false;
        switch (dir)
        {
            case Direction.Up:
                animator.SetBool("isside",false);
                Destination = new Vector2(transform.position.x, transform.position.y + MoveDistance);
                transform.localScale = Vector3.one;
                break;
            case Direction.Left:
                animator.SetBool("isside", true);
                Destination = new Vector2(transform.position.x - MoveDistance, transform.position.y);
                transform.localScale = Vector3.one;
                break;
            case Direction.Right:
                animator.SetBool("isside", true);
                Destination = new Vector2(transform.position.x + MoveDistance, transform.position.y);
                transform.localScale = new Vector3(-1, 1, 1);
                break;

        }
        animator.SetTrigger("jump");
    }

    public void JumpAnimationEvent()
    {
        IsJump = true ;
        spriteRenderer.sortingLayerName = "top" ;
        transform.parent = null ;
    }

    public void FinalJumpAnimationEvent()
    {
        IsJump = false;
        spriteRenderer.sortingLayerName = "centor";
        if(dir == Direction.Up&& !Isdead)
        {
            EventHandle.callgetpointevent(totalscore);
        }
    }

    private void DisableInput()
    {
        playerInput.enabled = false;
    }
}
