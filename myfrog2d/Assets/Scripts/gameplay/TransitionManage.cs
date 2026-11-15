using System.Collections;
using UnityEngine;
using UnityEngine.SceneManagement;

public class TransitionManage : MonoBehaviour
{
    public static TransitionManage instance;
    private CanvasGroup _canvasGroup;
    public float scaler;

    private void Awake()
    {
        if (instance != null && instance != this)
        {
            Destroy(gameObject);
            return;
        }

        instance = this;
        DontDestroyOnLoad(gameObject);
        _canvasGroup = GetComponent<CanvasGroup>();
    }

    private void Start()
    {
        StartCoroutine(fade(0));
    }

    public void Transition(string scenename)
    {
        Time.timeScale = 1;
        StartCoroutine(TransitiontoScene(scenename));
    }

    private IEnumerator TransitiontoScene(string scenename)
    {
        yield return fade(1);
        yield return SceneManager.LoadSceneAsync(scenename);
        yield return fade(0);
    }

    /// <summary>
    /// amount is 1 for black and 0 for transparent.
    /// </summary>
    private IEnumerator fade(int amount)
    {
        _canvasGroup.blocksRaycasts = true;
        while (!Mathf.Approximately(_canvasGroup.alpha, amount))
        {
            _canvasGroup.alpha = Mathf.MoveTowards(
                _canvasGroup.alpha,
                amount,
                Time.deltaTime * scaler);
            yield return null;
        }

        _canvasGroup.alpha = amount;
        _canvasGroup.blocksRaycasts = false;
    }
}
