using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using System;

public class EventHandle
{
    public static event Action<int> getpointevent;
    public static void callgetpointevent(int point)
    {
        if(getpointevent != null)
        {
            getpointevent.Invoke(point);
        }
    }

    public static event Action GameOverEvent;
    public static void callGameOverEvent()
    {
        GameOverEvent?.Invoke();
    }
}
