package tz.innovista.sts;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/*
 * Opens Android's print screen for the app page. The page's print styles show only the
 * report (#printArea), so the teacher gets the same A4 report as in Chrome, and can
 * choose a printer or "Save as PDF".
 */
@CapacitorPlugin(name = "StsPrint")
public class StsPrintPlugin extends Plugin {
    @PluginMethod
    public void print(final PluginCall call) {
        final String name = call.getString("name", "Subject Teacher System");
        final Boolean land = call.getBoolean("landscape", false);
        getActivity().runOnUiThread(() -> {
            try {
                WebView wv = getBridge().getWebView();
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                PrintAttributes.MediaSize size = Boolean.TRUE.equals(land)
                        ? PrintAttributes.MediaSize.ISO_A4.asLandscape()
                        : PrintAttributes.MediaSize.ISO_A4.asPortrait();
                PrintAttributes attrs = new PrintAttributes.Builder().setMediaSize(size).build();
                PrintDocumentAdapter adapter = wv.createPrintDocumentAdapter(name);
                pm.print(name, adapter, attrs);
                call.resolve();
            } catch (Exception e) {
                call.reject("Printing failed: " + e.getMessage());
            }
        });
    }
}
