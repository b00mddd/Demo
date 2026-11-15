using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class LeaderBoard : MonoBehaviour
{
    public List<ScoreRecord> ScoreRecordlist;

    private List<int> scorelist;

    private void OnEnable()
    {
        scorelist = GameManage.instance.GetScoreList();
    }
    private void Start()
    {
        SetLeaderBoardData();
    }
    public void SetLeaderBoardData()
    {
        for(int i = 0; i < ScoreRecordlist.Count; i++)
        {
           if(i< scorelist.Count)
           {
                ScoreRecordlist[i].SetScore(scorelist[i]);
                ScoreRecordlist[i].gameObject.SetActive(true);
           }else
                ScoreRecordlist[i].gameObject.SetActive(false);
        }
    } 
}
