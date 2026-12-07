package tz.innovista.sts;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/* Subject Teacher System (Innovista Prime). Registers the app's own printing plugin. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StsPrintPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
