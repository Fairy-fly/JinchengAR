package cn.jincheng.guide;

import android.app.Activity;
import android.hardware.*;
import android.os.SystemClock;

final class Compass implements SensorEventListener {
    interface Callback {void onHeading(float h);}
    private final Callback callback;
    private final SensorManager sensors;
    private final float[] r=new float[9];
    float declination;
    volatile float heading;
    volatile long last;
    volatile boolean cameraFacing;
    Compass(Activity a,Callback c){sensors=a.getSystemService(SensorManager.class);callback=c;}
    void start(){
        Sensor s=sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if(s!=null)sensors.registerListener(this,s,SensorManager.SENSOR_DELAY_UI);
    }
    void stop(){sensors.unregisterListener(this);last=0;}
    @Override public void onAccuracyChanged(Sensor s,int accuracy){}
    @Override public void onSensorChanged(SensorEvent e){
        if(e.accuracy<SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM ||
            (e.values.length>=5&&e.values[4]>Math.toRadians(30))){last=0;return;}
        long t=SystemClock.elapsedRealtime();
        if(t-last<90)return;
        SensorManager.getRotationMatrixFromVector(r,e.values);
        // In portrait use the back camera's projected forward vector, or screen top when flat.
        cameraFacing=Math.hypot(r[2],r[5])>0.48;
        double radians=cameraFacing?Math.atan2(-r[2],-r[5]):Math.atan2(r[1],r[4]);
        heading=(float)((Math.toDegrees(radians)+declination+360)%360);
        last=t;
        callback.onHeading(heading);
    }
}
