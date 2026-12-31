using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using System.IO;
using Newtonsoft.Json;

public class GameManage : MonoBehaviour
{
    public List<int> ScoreList;

    public int Score;

    private string datapath;

    public static GameManage instance;
    
    private void Awake()
    {
        datapath = Application.persistentDataPath + "/leaderboard.json";
        ScoreList = GetScoreList();
        if(instance==null)
            instance = this;
        else
            Destroy(gameObject);

        DontDestroyOnLoad(this);
    }
    private void OnEnable()
    {
        EventHandle.GameOverEvent += OnGameOverEvent;
        EventHandle.getpointevent += ObGetPointEvent;
    }

    private void OnDisable()
    {
        EventHandle.GameOverEvent -= OnGameOverEvent;
        EventHandle.getpointevent -= ObGetPointEvent;
    }

    private void OnGameOverEvent()
    {
        if (!ScoreList.Contains(Score))
        {
            ScoreList.Add(Score);
        }
        ScoreList.Sort();
        ScoreList.Reverse();
        File.WriteAllText(datapath,JsonConvert.SerializeObject(ScoreList));

    }
    private void ObGetPointEvent(int point)
    {
        Score = point;
    }
    /// <summary>
    /// ªÒ»°leaderboard
    /// </summary>
    /// <returns></returns>
    public List<int> GetScoreList()
    {
        if (File.Exists(datapath))
        {
            string jsonData = File.ReadAllText(datapath);
            return JsonConvert.DeserializeObject<List<int>>(jsonData);
        }
        return new List<int>();
    }

}
