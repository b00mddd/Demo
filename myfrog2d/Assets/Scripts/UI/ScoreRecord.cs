using System.Collections;
using System.Collections.Generic;
using System.Drawing;
using UnityEngine;
using UnityEngine.UI;

public class ScoreRecord : MonoBehaviour
{
    public Text scoretext;
    public void SetScore(int point)
    {
        scoretext.text = point.ToString();
    }
}
