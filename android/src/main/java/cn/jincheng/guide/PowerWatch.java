package cn.jincheng.guide;

import android.app.Activity;
import android.content.*;
import android.os.*;

/** Monitor while foreground only. Treat charging separately from system power saver. */
final class PowerWatch extends BroadcastReceiver {
    interface Change {void powerChanged(boolean low);}
    private final Activity host;
    private final Change onChange;
    private boolean registered;
    volatile boolean low;
    PowerWatch(Activity a,Change c){host=a;onChange=c;low=read();}
    boolean read(){
        return fromBattery(host.registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED)));
    }
    private boolean fromBattery(Intent snapshot){
        if(host.getSystemService(PowerManager.class).isPowerSaveMode())return true;
        if(snapshot==null)return false;
        int level=snapshot.getIntExtra(BatteryManager.EXTRA_LEVEL,-1);
        int scale=snapshot.getIntExtra(BatteryManager.EXTRA_SCALE,100);
        int plugged=snapshot.getIntExtra(BatteryManager.EXTRA_PLUGGED,0);
        return level>=0&&scale>0&&level*100<=20*scale&&plugged==0;
    }
    void start(){
        if(registered)return;
        IntentFilter filter=new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        filter.addAction(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED);
        if(Build.VERSION.SDK_INT>=33)host.registerReceiver(this,filter,Context.RECEIVER_NOT_EXPORTED);
        else host.registerReceiver(this,filter);
        registered=true;
        low=read();
        onChange.powerChanged(low);
    }
    void stop(){
        if(registered){host.unregisterReceiver(this);registered=false;}
    }
    @Override public void onReceive(Context c,Intent i){
        boolean now=Intent.ACTION_BATTERY_CHANGED.equals(i.getAction())?fromBattery(i):read();
        if(registered&&now!=low){low=now;onChange.powerChanged(low);}
    }
}

