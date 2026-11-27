package expo.modules.noorwidget

import android.content.Context
import android.content.SharedPreferences

/**
 * Widget state lives in SharedPreferences so it survives process death and is
 * readable from every receiver without the JS runtime.
 */
object NoorWidgetStore {
  private const val PREFS = "noor-widget-state"

  fun prefs(ctx: Context): SharedPreferences =
    ctx.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  /** Write state pushed from JS. Widget taps are merged in (see pendingInc). */
  fun write(ctx: Context, state: Map<String, Any?>) {
    val p = prefs(ctx).edit()
    (state["nextAt"] as? Number)?.let { p.putLong("nextAt", it.toLong()) }
    state["nextLabel"]?.let { p.putString("nextLabel", it.toString()) }
    state["nextTimeLabel"]?.let { p.putString("nextTimeLabel", it.toString()) }
    state["currentLabel"]?.let { p.putString("currentLabel", it.toString()) }
    state["hijriLabel"]?.let { p.putString("hijriLabel", it.toString()) }
    (state["ramadanActive"] as? Boolean)?.let { p.putBoolean("ramadanActive", it) }
    state["ramadanTitle"]?.let { p.putString("ramadanTitle", it.toString()) }
    state["ramadanSub"]?.let { p.putString("ramadanSub", it.toString()) }
    state["tasbeehLabel"]?.let { p.putString("tasbeehLabel", it.toString()) }
    (state["tasbeehTarget"] as? Number)?.let { p.putInt("tasbeehTarget", it.toInt()) }

    // Merge tasbeeh taps made from the widget since the last app sync.
    val pending = prefs(ctx).getInt("pendingInc", 0)
    (state["tasbeehCount"] as? Number)?.let {
      p.putInt("tasbeehCount", it.toInt() + pending)
      p.putInt("pendingInc", 0)
    }

    val rows = state["todayRows"] as? List<*>
    if (rows != null) {
      val joined = rows.joinToString(";") { row ->
        val m = row as? Map<*, *>
        "${m?.get("name") ?: ""}|${m?.get("time") ?: ""}"
      }
      p.putString("todayRows", joined)
    }
    p.apply()
  }

  /** A widget tap: bump the counter now and remember it for the next app sync. */
  fun incrementTasbeeh(ctx: Context) {
    val p = prefs(ctx)
    p.edit()
      .putInt("tasbeehCount", p.getInt("tasbeehCount", 0) + 1)
      .putInt("pendingInc", p.getInt("pendingInc", 0) + 1)
      .apply()
  }

  fun resetTasbeeh(ctx: Context) {
    prefs(ctx).edit().putInt("tasbeehCount", 0).putInt("pendingInc", 0).apply()
  }
}
