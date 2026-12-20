package cn.jincheng.guide;

import android.app.Activity;
import android.hardware.*;
import android.os.*;
import android.view.Surface;

final class Compass implements SensorEventListener {
    static final class Reading {
        final float heading;
        final long timestamp;
        final boolean cameraFacing;
        Reading(float angle,long t,boolean facing){heading=angle;timestamp=t;cameraFacing=facing;}
    }
    interface Callback {void onHeading(Reading reading);}
    private final Activity host;
    private final Callback callback;
    private final SensorManager sensors;
    private final float[] r=new float[9];
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable expire=this::lost;
    private boolean running;
    float declination;
    volatile Reading latest;
    Compass(Activity a,Callback c){
        host=a;
        sensors=a.getSystemService(SensorManager.class);
        callback=c;
    }
    boolean start(){
        if(running)return true;
        Sensor s=sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        running=s!=null&&sensors.registerListener(this,s,SensorManager.SENSOR_DELAY_UI);
        return running;
    }
    private void lost(){
        if(latest!=null){latest=null;callback.onHeading(null);}
    }
    void stop(){
        running=false;
        handler.removeCallbacks(expire);
        sensors.unregisterListener(this);
        lost();
    }
    @Override public void onAccuracyChanged(Sensor s,int accuracy){
        if(accuracy<SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM)lost();
    }
    @Override public void onSensorChanged(SensorEvent e){
        if(!running)return;
        long t=e.timestamp/1000000;
        long age=SystemClock.elapsedRealtime()-t;
        if(age<0||age>350||e.accuracy<SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM||
           (e.values.length>=5&&(!Float.isFinite(e.values[4])||e.values[4]>Math.toRadians(20)))){
            lost();return;
        }
        Reading prior=latest;
        if(prior!=null&&t-prior.timestamp<65)return;
        SensorManager.getRotationMatrixFromVector(r,e.values);
        // Device -Z is rear camera forward. Flat devices use the current screen top.
        boolean facing=Math.hypot(r[2],r[5])>(prior!=null&&prior.cameraFacing?.48:.56);
        double radians;
        if(facing)radians=Math.atan2(-r[2],-r[5]);
        else switch(host.getWindowManager().getDefaultDisplay().getRotation()){
            case Surface.ROTATION_90:radians=Math.atan2(-r[0],-r[3]);break;
            case Surface.ROTATION_180:radians=Math.atan2(-r[1],-r[4]);break;
            case Surface.ROTATION_270:radians=Math.atan2(r[0],r[3]);break;
            default:radians=Math.atan2(r[1],r[4]);
        }
        if(!Double.isFinite(radians)){lost();return;}
        latest=new Reading((float)Direction.wrap(Math.toDegrees(radians)+declination),t,facing);
        handler.removeCallbacks(expire);
        handler.postDelayed(expire,800-age);
        callback.onHeading(latest);
    }
}
