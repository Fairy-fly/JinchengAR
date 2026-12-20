package cn.jincheng.guide;

import android.os.*;
import android.view.*;

/** Android's view feedback honours device haptic preferences, including devices without a vibrator. */
final class Haptics {
    private long last;
    void cue(View view,String event){
        if(view==null||!view.hasWindowFocus()||!view.isHapticFeedbackEnabled())return;
        long now=SystemClock.elapsedRealtime();
        if(now-last<750)return;
        int effect;
        if("stop".equals(event))effect=HapticFeedbackConstants.LONG_PRESS;
        else if("align".equals(event))effect=Build.VERSION.SDK_INT>=30?
            HapticFeedbackConstants.CONFIRM:HapticFeedbackConstants.VIRTUAL_KEY;
        else if("turn".equals(event))effect=HapticFeedbackConstants.CLOCK_TICK;
        else return;
        last=now;
        view.performHapticFeedback(effect);
    }
}
