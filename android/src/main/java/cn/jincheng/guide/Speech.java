package cn.jincheng.guide;

import android.app.Activity;
import android.os.*;
import android.speech.tts.*;
import java.util.*;

/** Lazily select an installed, offline Chinese voice. Never submit text to a network voice. */
final class Speech {
    private final Activity host;
    private final Runnable unavailable;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable timeout=this::fail;
    private TextToSpeech engine;
    private String pending,current;
    private int generation,sequence;
    private boolean ready;
    Speech(Activity host,Runnable error){this.host=host;unavailable=error;}
    void speak(String message){
        if(message==null||message.trim().isEmpty())return;
        pending=message.substring(0,Math.min(message.length(),500));
        if(ready){play();return;}
        if(engine!=null)return;
        final int attempt=++generation;
        handler.postDelayed(timeout,6000);
        try{
            engine=new TextToSpeech(host.getApplicationContext(),status->handler.post(()->{
                if(generation!=attempt||engine==null)return;
                handler.removeCallbacks(timeout);
                try{
                    if(status!=TextToSpeech.SUCCESS){fail();return;}
                    Voice local=null;
                    for(Voice v:engine.getVoices()){
                        Locale l=v.getLocale();
                        if(!"zh".equals(l.getLanguage())||v.isNetworkConnectionRequired()||
                           v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
                        if("CN".equals(l.getCountry())){local=v;break;}
                        if(l.getCountry().isEmpty())local=v;
                    }
                    if(local==null||engine.setVoice(local)!=TextToSpeech.SUCCESS){fail();return;}
                    engine.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                        public void onStart(String id){}
                        public void onDone(String id){handler.post(()->{if(id.equals(current))current=null;});}
                        public void onError(String id){handler.post(()->{if(id.equals(current))fail();});}
                    });
                    ready=true;play();
                }catch(RuntimeException ex){fail();}
            }));
        }catch(RuntimeException ex){fail();}
    }
    private void play(){
        if(pending==null)return;
        current="guide-"+(++sequence);
        String message=pending;
        pending=null;
        try{
            if(engine.speak(message,TextToSpeech.QUEUE_FLUSH,null,current)!=TextToSpeech.SUCCESS)fail();
        }catch(RuntimeException ex){fail();}
    }
    void stop(){
        pending=current=null;
        if(engine!=null)try{engine.stop();}catch(RuntimeException ignored){}
    }
    void close(){
        generation++;handler.removeCallbacks(timeout);stop();
        if(engine!=null)try{engine.shutdown();}catch(RuntimeException ignored){}
        engine=null;ready=false;
    }
    private void fail(){
        boolean report=current!=null||pending!=null;
        close();
        if(report)unavailable.run();
    }
}
