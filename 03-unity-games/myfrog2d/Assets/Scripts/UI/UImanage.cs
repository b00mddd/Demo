using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.SceneManagement;

public class UImanage : MonoBehaviour
{
    public Text Score;
    public GameObject gameoverpanio;
    public GameObject leaderboard;
    private void Start()
    {
        
    }

    private void OnEnable()
    {
        Time.timeScale = 1.0f;  
        EventHandle.getpointevent += OnGetPointEvent;
        EventHandle.GameOverEvent += OnGameOverEvent;
    }

   

    private void OnDisable()
    {
        EventHandle.getpointevent -= OnGetPointEvent;
        EventHandle.GameOverEvent -= OnGameOverEvent;
    }

    

    private void OnGetPointEvent(int point)
    {
        Score.text = "Score: " + point.ToString();
    }

    private void OnGameOverEvent()
    {
        gameoverpanio.SetActive(true);
        if (gameoverpanio.activeInHierarchy)
        {
            Time.timeScale = 0.0f;
        }
    }
    /// <summary>
    /// ButtonEvent
    /// </summary>
    public void Restartgame()
    {
        //SceneManager.LoadScene(SceneManager.GetActiveScene().name);
        gameoverpanio.SetActive(false);
        TransitionManage.instance.Transition("glayplay");
    }
    public void BacktoMain()
    {
        gameoverpanio.SetActive(false);
        TransitionManage.instance.Transition("Title");
    }

    public void LeaderBoard()
    {
        leaderboard.SetActive(true);
    }
}
