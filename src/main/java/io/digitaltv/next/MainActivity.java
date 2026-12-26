package io.digitaltv.next;

import android.app.Activity;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import androidx.media3.common.*;
import androidx.media3.exoplayer.*;
import androidx.media3.ui.PlayerView;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import org.json.*;
import java.net.*;
import java.io.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
    private final Handler ui=new Handler(Looper.getMainLooper());
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private WebView web;
    private FrameLayout root,screen;
    private PlayerView surface;
    private TextView title,details,hint;
    private android.graphics.Typeface mono,bold;
    private LinearLayout panel;
    private View spinner; private ProgressBar liveBar; private volatile boolean filtering;
    private ExoPlayer player;
    private JSONArray channels;
    private int index,source;
    private String quality;
    private boolean failed;
    private int recoveries;
    private long lastPos=-1;
    private int frozen;
    private final Runnable timeout=this::retry;
    private final Runnable watchdog=this::watch;
    private final Runnable hide=()->{if(panel!=null)panel.setVisibility(View.GONE);};

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        mono=android.graphics.Typeface.createFromAsset(getAssets(),"fonts/JetBrainsMono-Regular.ttf");
        bold=android.graphics.Typeface.createFromAsset(getAssets(),"fonts/JetBrainsMono-Bold.ttf");
        root=new FrameLayout(this);
        setContentView(root);
        web=new WebView(this);
        root.addView(web);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,String url){return true;}
        });
        web.setBackgroundColor(Color.TRANSPARENT);
        web.addJavascriptInterface(new Bridge(),"DigitalTV");
        web.loadUrl("file:///android_asset/index.html");
        web.requestFocus();
    }
    class Bridge {
        @JavascriptInterface public void backToVideo(){ui.post(()->{if(browsing&&player!=null)returnToVideo();});}
        @JavascriptInterface public void filterMode(boolean value){filtering=value;}
        @JavascriptInterface public void play(String data,int position,String mode){
            try{
                JSONArray list=new JSONArray(data);
                if(position<0||position>=list.length())return;
                ui.post(()->{
                    if(isFinishing()||(screen!=null&&!browsing))return;
                    if(browsing){
                        boolean same=quality.equals(mode)&&!failed&&current().optJSONArray("urls").optString(source).equals(list.optJSONObject(position).optJSONArray("urls").optString(0));
                        if(quality.equals(mode)){
                            channels=list;index=position;focused=1;
                            returnToVideo();
                            if(!same)tune(0);else player.play();
                            return;
                        }
                        releaseVideo(false);
                    }
                    channels=list;quality=mode;index=position;
                    open();tune(0);
                });
            }catch(JSONException ignored){}
        }
        @JavascriptInterface public void fetchPlaylist(String address,String id){
            worker.execute(()->{
                String data="",err="";
                try{
                    HttpURLConnection conn=(HttpURLConnection)new URL(address).openConnection();
                    conn.setConnectTimeout(9000);conn.setReadTimeout(15000);
                    try(InputStream in=conn.getInputStream();ByteArrayOutputStream buf=new ByteArrayOutputStream()){
                        byte[] bytes=new byte[16384];int n;
                        while((n=in.read(bytes))!=-1){
                            if(buf.size()+n>10000000)throw new IOException("Плейлист больше 10 МБ");
                            buf.write(bytes,0,n);
                        }
                        data=buf.toString("UTF-8");
                    }finally{conn.disconnect();}
                }catch(Exception e){err=e.toString();}
                String js="tvPlaylistResult("+JSONObject.quote(id)+","+JSONObject.quote(data)+","+JSONObject.quote(err)+")";
                ui.post(()->{if(!isDestroyed())web.evaluateJavascript(js,null);});
            });
        }
    }
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    TextView line(int size,int color){
        TextView t=new TextView(this);t.setTypeface(mono);t.setTextSize(size);t.setTextColor(color);t.setSingleLine();
        t.setEllipsize(android.text.TextUtils.TruncateAt.END);panel.addView(t);return t;
    }
    void open(){
        web.setVisibility(View.INVISIBLE);
        screen=new FrameLayout(this);screen.setBackgroundColor(Color.BLACK);
        root.addView(screen);
        surface=new PlayerView(this);surface.setUseController(false);
        screen.addView(surface);
        spinner=new View(this){
            final android.graphics.Paint ink=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            final float unit=getResources().getDisplayMetrics().density;
            final int[] colors={0xff639b67,0xff82c966,0xffb5fa83,0xff82c966,0xff639b67};
            @Override protected void onDraw(android.graphics.Canvas c){
                final double phase=(SystemClock.uptimeMillis()%1600)*(Math.PI*2/1600);
                c.save();c.translate(getWidth()*.5f,getHeight()*.5f);c.scale(unit,unit);
                
                c.skew(-.404f,0);
                for(int i=0;i<5;i++){
                    float a=(float)(.5+.5*Math.cos(phase-i*.89));
                    float h=4+(2-Math.abs(2-i))*2.5f+11*a*a;
                    float x=(i-2)*9;
                    ink.setColor(colors[i]);ink.setAlpha((int)(158+97*a));
                    c.drawRoundRect(x-2.7f,-h,x+2.7f,h,2.7f,2.7f,ink);
                }
                c.restore();
                if(isShown())postInvalidateOnAnimation();
            }
        };
        screen.addView(spinner,new FrameLayout.LayoutParams(dp(88),dp(88),Gravity.CENTER));

        makePanel();
        DefaultHttpDataSource.Factory http=new DefaultHttpDataSource.Factory()
            .setUserAgent("AndroidXMedia3/1.5.1")
            .setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(15000).setReadTimeoutMs(20000);
        player=new ExoPlayer.Builder(this).setMediaSourceFactory(new DefaultMediaSourceFactory(http).setLiveTargetOffsetMs(10000))
            .setLoadControl(new DefaultLoadControl.Builder()
                .setBufferDurationsMs(50000,50000,1500,2500)
                .setPrioritizeTimeOverSizeThresholds(true)
                .setTargetBufferBytes(32*1024*1024)
                .build())
            .setLivePlaybackSpeedControl(new DefaultLivePlaybackSpeedControl.Builder()
                .setFallbackMinPlaybackSpeed(0.97f).setFallbackMaxPlaybackSpeed(1.04f).build())
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build();
        surface.setPlayer(player);
        player.setAudioAttributes(AudioAttributes.DEFAULT,true);
        TrackSelectionParameters.Builder params=player.getTrackSelectionParameters().buildUpon();
        if("economy".equals(quality))params.setMaxVideoBitrate(1000000);
        if("hd".equals(quality))params.setMaxVideoSize(1280,720);
        player.setTrackSelectionParameters(params.build());
        player.addListener(new Player.Listener(){
            @Override public void onPlayerError(PlaybackException error){
                android.util.Log.w("DigitalTV","player error "+error.errorCode+" "+error.getMessage());
                if(error.errorCode==PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW){recover();return;}
                scheduleRetry(800);
            }
            @Override public void onPlaybackStateChanged(int state){
                if(player==null)return;
                if(state==Player.STATE_READY){recoveries=0;frozen=0;failed=false;ui.removeCallbacks(timeout);show();}
                if(state==Player.STATE_BUFFERING){scheduleRetry(20000);show();}
                if(state==Player.STATE_ENDED)scheduleRetry(400);
            }
            @Override public void onIsPlayingChanged(boolean playing){if(player!=null)show();}
        });
        screen.setKeepScreenOn(true);surface.setOnClickListener(v->{if(panel.getVisibility()==View.VISIBLE)panel.setVisibility(View.GONE);else show();});
        ui.removeCallbacks(watchdog);ui.postDelayed(watchdog,4000);
    }
    void scheduleRetry(int delay){ui.removeCallbacks(timeout);ui.postDelayed(timeout,delay);}
    JSONObject current(){return channels.optJSONObject(index);}
    void tune(int n){
        source=n;failed=false;recoveries=0;frozen=0;lastPos=-1;ui.removeCallbacks(timeout);
        String url=current().optJSONArray("urls").optString(n);
        MediaItem.Builder item=new MediaItem.Builder().setUri(url)
            .setLiveConfiguration(new MediaItem.LiveConfiguration.Builder()
                .setTargetOffsetMs(10000).setMinPlaybackSpeed(0.97f).setMaxPlaybackSpeed(1.04f).build());
        if(url.contains(".m3u8"))item.setMimeType(MimeTypes.APPLICATION_M3U8);
        else if(url.contains(".mpd"))item.setMimeType(MimeTypes.APPLICATION_MPD);
        player.setMediaItem(item.build());player.prepare();player.play();show();
    }
    void recover(){
        if(player==null)return;
        failed=false;
        android.util.Log.w("DigitalTV","recover source="+source+" attempt="+recoveries);
        player.seekToDefaultPosition();
        player.prepare();
        player.play();
        show();
        scheduleRetry(20000);
    }
    void retry(){
        if(player==null||channels==null)return;
        recoveries++;
        if(recoveries<=2){recover();return;}
        int count=current().optJSONArray("urls").length();
        if(source+1<count){tune(source+1);return;}
        failed=true;show();
        recoveries=0;
        ui.postDelayed(()->{if(player!=null){failed=false;tune(0);}},5000);
    }
    void watch(){
        if(player==null)return;
        if(!failed&&player.getPlayWhenReady()&&player.getPlaybackState()==Player.STATE_READY){
            long pos=player.getCurrentPosition();
            if(pos==lastPos)frozen++; else frozen=0;
            lastPos=pos;
            if(frozen>=3){
                frozen=0;
                if(player.isCurrentMediaItemLive()&&player.getCurrentLiveOffset()>20000)player.seekToDefaultPosition();
                else recover();
            }else if(player.isCurrentMediaItemLive()){
                long offset=player.getCurrentLiveOffset();
                if(offset!=C.TIME_UNSET&&offset>45000)player.seekToDefaultPosition();
            }
        }else frozen=0;
        ui.postDelayed(watchdog,4000);
    }
    private final TextView[] controls=new TextView[6];
    private int focused=1;
    private LinearLayout row;
    private final Runnable tick=new Runnable(){
        public void run(){
            if(player!=null&&panel.getVisibility()==View.VISIBLE){
                info();ui.postDelayed(this,1000);
            }
        }
    };
    void makePanel(){
        panel=new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xfa040706,0x22050908,0x00050908,0x33050908,0xfa050908}));
        panel.setPadding(dp(34),dp(20),dp(34),dp(22));
        LinearLayout top=new LinearLayout(this);top.setGravity(Gravity.CENTER_VERTICAL);
        panel.addView(top,new LinearLayout.LayoutParams(-1,-2));
        ImageView mark=new ImageView(this);mark.setImageResource(R.drawable.digital_icon);
        top.addView(mark,new LinearLayout.LayoutParams(dp(36),dp(36)));
        title=new TextView(this);title.setTextColor(Color.WHITE);title.setTypeface(bold);title.setTextSize(20);
        title.setShadowLayer(5,0,1,Color.BLACK);title.setSingleLine();title.setEllipsize(android.text.TextUtils.TruncateAt.END);
        title.setPadding(dp(12),0,dp(14),0);
        top.addView(title,new LinearLayout.LayoutParams(0,-2,1));
        details=new TextView(this);details.setTextColor(0xffe6f4ea);details.setTypeface(mono);details.setTextSize(13);
        details.setShadowLayer(5,0,1,Color.BLACK);details.setSingleLine();details.setMaxWidth((int)(getResources().getDisplayMetrics().widthPixels*.64));
        details.setEllipsize(android.text.TextUtils.TruncateAt.END);top.addView(details);
        panel.addView(new Space(this),new LinearLayout.LayoutParams(-1,0,1));
        hint=line(13,0xffe2e8e4);hint.setShadowLayer(5,0,1,Color.BLACK);
        liveBar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        liveBar.setMax(1000);liveBar.setProgressTintList(android.content.res.ColorStateList.valueOf(0xffb5fa83));
        liveBar.setProgressBackgroundTintList(android.content.res.ColorStateList.valueOf(0x66ffffff));
        panel.addView(liveBar,new LinearLayout.LayoutParams(-1,dp(12)));
        row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(0,dp(10),0,0);
        panel.addView(row,new LinearLayout.LayoutParams(-1,-2));
        String[] labels={"❮","Ⅱ","❯","К эфиру","Источник","Каталог"};
        String[] actions={"Предыдущий канал","Пауза","Следующий канал","К прямому эфиру","Сменить источник","В каталог"};
        for(int i=0;i<controls.length;i++){
            int action=i;
            TextView t=controls[i]=new TextView(this);t.setTypeface(mono);
            t.setText(i<3?"":labels[i]);t.setContentDescription(actions[i]);t.setTextSize(i<3?19:13);t.setGravity(Gravity.CENTER);
            t.setSingleLine();t.setFocusable(true);t.setClickable(true);
            t.setFocusableInTouchMode(true);
            t.setOnClickListener(v->activate(action));
            t.setOnFocusChangeListener((v,on)->{if(on){focused=action;paintButtons();}});
            if(i==3)row.addView(new Space(this),new LinearLayout.LayoutParams(0,1,1));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dp(i<3?44:123),dp(44));
            lp.setMargins(dp(4),0,dp(4),0);row.addView(t,lp);
        }
        screen.addView(panel,new FrameLayout.LayoutParams(-1,-1));
        panel.setOnClickListener(v->panel.setVisibility(View.GONE));
        focused=1;


    }
    void paintButtons(){
        for(int i=0;i<controls.length;i++){
            TextView t=controls[i];if(t==null)continue;
            GradientDrawable fill=new GradientDrawable();
            fill.setColor(Color.TRANSPARENT);
            if(i==focused){
                GradientDrawable line=new GradientDrawable();
                line.setColor(0xffb5fa83);
                android.graphics.drawable.LayerDrawable layers=new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{fill,line});
                layers.setLayerGravity(1,Gravity.BOTTOM);
                layers.setLayerHeight(1,dp(2));
                t.setBackground(layers);
            }else t.setBackground(fill);
            t.setTypeface(i==focused?bold:mono);
            int flags=t.getPaintFlags()&~android.graphics.Paint.UNDERLINE_TEXT_FLAG;
            t.setPaintFlags(i==focused&&t.length()>0?flags|android.graphics.Paint.UNDERLINE_TEXT_FLAG:flags);
            int[] symbols={R.drawable.action_prev,failed?R.drawable.action_repeat:player!=null&&player.getPlayWhenReady()?R.drawable.action_pause:R.drawable.action_play,R.drawable.action_next,R.drawable.action_live,R.drawable.action_source,R.drawable.action_list};
            android.graphics.drawable.Drawable icon=getDrawable(symbols[i]).mutate();int size=dp(i<3?24:18);icon.setBounds(0,0,size,size);icon.setTint(i==focused?0xffb5fa83:0xfff1f3f1);
            t.setPadding(dp(i<3?10:12),0,dp(i<3?10:10),dp(4));t.setCompoundDrawablePadding(dp(i<3?0:4));t.setCompoundDrawables(icon,null,null,null);t.setTextColor(i==focused?0xffb5fa83:0xfff1f3f1);
        }
    }
    void info(){
        boolean loading=!failed&&player.getPlaybackState()!=Player.STATE_READY;
        spinner.setVisibility(loading?View.VISIBLE:View.GONE);
        Format video=player.getVideoFormat();
        String status=failed?"Эфир недоступен":!player.getPlayWhenReady()?"Пауза":loading?"Подключение…":
            player.isCurrentMediaItemLive()&&player.getCurrentLiveOffset()>30000?"С задержкой":"В эфире";
        int count=current().optJSONArray("urls").length();
        String zone=current().optString("zone");
        java.text.SimpleDateFormat time=new java.text.SimpleDateFormat("HH:mm",java.util.Locale.ROOT);
        if(!zone.isEmpty())time.setTimeZone(java.util.TimeZone.getTimeZone(zone));
        String resolution=video!=null&&video.height>0?video.height+"p     ":"";
        String bitrate=video!=null&&video.bitrate>0?String.format(java.util.Locale.US,"%.1f Мбит/с     ",video.bitrate/1000000f):"";
        String local=java.util.TimeZone.getDefault().getID().equals("Europe/Moscow")?"Москва":"Местное";
        details.setText(resolution+bitrate+local+"  "+android.text.format.DateFormat.format("HH:mm",new java.util.Date())+"    /    "+current().optString("country")+"  "+time.format(new java.util.Date()));
        title.setText(current().optString("name"));
        hint.setText(status+"      ·      "+current().optString("genre")+"      ·      "+(index+1)+" / "+channels.length()+"      ·      ↑ Каналы"+
            (count>1?"      ·      Источник "+(source+1)+" из "+count:""));
        long duration=player.getDuration();
        boolean canSeek=!failed&&duration>0&&player.isCurrentMediaItemSeekable();
        liveBar.setVisibility(canSeek?View.VISIBLE:View.GONE);
        if(canSeek)liveBar.setProgress((int)Math.min(1000,1000L*player.getCurrentPosition()/duration));
        
        controls[1].setContentDescription(failed?"Повторить":player.getPlayWhenReady()?"Пауза":"Продолжить");

        controls[4].setVisibility(count>1?View.VISIBLE:View.GONE);
        controls[0].setVisibility(channels.length()>1?View.VISIBLE:View.GONE);
        controls[2].setVisibility(channels.length()>1?View.VISIBLE:View.GONE);
        controls[3].setVisibility(failed?View.GONE:View.VISIBLE);
    }
    private boolean browsing;
    void browse(){
        if(browsing||player==null)return;
        browsing=true;
        ui.removeCallbacks(tick);ui.removeCallbacks(hide);
        panel.setVisibility(View.GONE);
        web.bringToFront();web.setVisibility(View.VISIBLE);web.requestFocus();
        web.evaluateJavascript("window.resumeChannel("+index+",true)",null);
    }
    void returnToVideo(){
        browsing=false;filtering=false;
        web.setVisibility(View.INVISIBLE);screen.bringToFront();
        focused=1;show();
    }
    void show(){
        if(browsing)return;
        ui.removeCallbacks(hide);ui.removeCallbacks(tick);
        int target=focused;panel.setVisibility(View.VISIBLE);focused=target;info();
        if(controls[focused].getVisibility()!=View.VISIBLE)focused=1;
        controls[focused].requestFocus();paintButtons();
        ui.postDelayed(tick,1000);
        if(player.isPlaying()&&!failed)ui.postDelayed(hide,6500);
    }
    void activate(int action){
        focused=action;
        switch(action){
            case 0:case 2:index=(index+channels.length()+(action==2?1:-1))%channels.length();tune(0);break;
            case 1:
                if(failed)tune(0);
                else {player.setPlayWhenReady(!player.getPlayWhenReady());show();}
                break;
            case 3:if(failed)tune(0);else{player.seekToDefaultPosition();player.play();show();}break;
            case 4:tune((source+1)%current().optJSONArray("urls").length());break;
            case 5:browse();break;
        }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e){
        int key=e.getKeyCode();
        if(player==null||browsing){
            if((filtering||browsing)&&key>=19&&key<=22){if(e.getAction()==KeyEvent.ACTION_DOWN)web.evaluateJavascript("tvArrow("+key+")",null);return true;}
            return super.dispatchKeyEvent(e);
        }
        boolean visible=panel.getVisibility()==View.VISIBLE;
        if(!((key>=19&&key<=23)||key==4||key==66||key==85||key==126||key==127||key==166||key==167||key==87||key==88||key==160||key==165||key==89||key==90||key==86))
            return super.dispatchKeyEvent(e);
        if(e.getAction()!=KeyEvent.ACTION_DOWN)return true;

        if(e.getRepeatCount()!=0)return true;

        switch(key){
            case 4:case 86:close();break;
            case 89:case 90:if(player.isCurrentMediaItemSeekable()){player.seekTo(Math.max(0,player.getCurrentPosition()+(key==89?-10000:10000)));show();}else activate(key==89?0:2);break;
            case 87:case 166:activate(2);break;
            case 88:case 167:activate(0);break;
            case 21:case 22:
                if(!visible){activate(key==22?2:0);break;}
                do{focused=(focused+(key==22?1:5))%6;}while(controls[focused].getVisibility()!=View.VISIBLE);
                show();break;
            case 23:case 66:case 160:
                if(visible)controls[focused].performClick();
                else activate(1);
                break;
            case 85:activate(1);break;
            case 126:if(failed)tune(0);else{player.play();show();}break;
            case 127:player.pause();show();break;
            case 19:browse();break;
            case 165:focused=1;show();break;
            case 20:if(visible)panel.setVisibility(View.GONE);else{focused=1;show();}break;
        }
        return true;
    }



    void close(){releaseVideo(true);}
    void releaseVideo(boolean restore){
        if(player==null)return;
        browsing=false;ui.removeCallbacks(tick);ui.removeCallbacks(watchdog);ExoPlayer old=player;player=null;ui.removeCallbacks(timeout);ui.removeCallbacks(hide);
        surface.setPlayer(null);old.release();root.removeView(screen);
        screen=null;surface=null;panel=null;row=null;title=details=hint=null;spinner=null;liveBar=null;java.util.Arrays.fill(controls,null);web.setVisibility(View.VISIBLE);web.requestFocus();
        if(restore)web.evaluateJavascript("window.resumeChannel("+index+")",null);channels=null;
    }
    @Override public void onBackPressed(){
        if(player!=null&&!browsing)close();
        else web.evaluateJavascript("window.tvBack && tvBack()",v->{if(!"true".equals(v))finish();});
    }
    @Override protected void onStop(){close();super.onStop();}
    @Override protected void onDestroy(){worker.shutdownNow();web.destroy();super.onDestroy();}
}
