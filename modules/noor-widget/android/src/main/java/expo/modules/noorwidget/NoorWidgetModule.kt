package expo.modules.noorwidget

import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.react.androidContext
import org.json.JSONArray
import org.json.JSONObject

/**
 * JS bridge: the app pushes widget state as a JSON string (next prayer, today's
 * times, Ramadan info, tasbeeh count); the native side renders and ticks from
 * there. Countdown maths run natively so widgets stay accurate without JS.
 */
@ExpoModule("NoorWidget")
class NoorWidgetModule : Module() {

  @JS
  suspend fun setState(json: String) {
    val ctx = androidContext
    val state = jsonToMap(JSONObject(json))
    NoorWidgetStore.write(ctx, state)
    WidgetRefresher.arm(ctx)
    WidgetRenderer.refreshAll(ctx)
  }

  @JS
  suspend fun refresh() {
    WidgetRenderer.refreshAll(androidContext)
  }

  @JS
  suspend fun resetTasbeeh() {
    NoorWidgetStore.resetTasbeeh(androidContext)
    WidgetRenderer.refreshAll(androidContext)
  }

  private fun jsonToMap(obj: JSONObject): Map<String, Any?> {
    val out = HashMap<String, Any?>()
    for (key in obj.keys()) {
      out[key] = convert(obj.get(key))
    }
    return out
  }

  private fun convert(value: Any?): Any? = when (value) {
    JSONObject.NULL -> null
    is JSONObject -> jsonToMap(value)
    is JSONArray -> {
      val list = ArrayList<Any?>()
      for (i in 0 until value.length()) {
        list.add(convert(value.get(i)))
      }
      list
    }
    else -> value
  }
}
