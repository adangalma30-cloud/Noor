package expo.modules.noorwidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import java.util.Locale

/**
 * Builds RemoteViews for each widget type from SharedPreferences state.
 * Countdowns are computed natively so they stay accurate without JS.
 */
object WidgetRenderer {

  fun refreshAll(ctx: Context) {
    val mgr = AppWidgetManager.getInstance(ctx)
    render(ctx, mgr, NextPrayerWidget::class.java, R.layout.widget_next_prayer)
    render(ctx, mgr, TodayTimesWidget::class.java, R.layout.widget_today_times)
    render(ctx, mgr, RamadanWidget::class.java, R.layout.widget_ramadan)
    render(ctx, mgr, TasbeehWidget::class.java, R.layout.widget_tasbeeh)
  }

  private fun render(ctx: Context, mgr: AppWidgetManager, cls: Class<*>, layout: Int) {
    val ids = mgr.getAppWidgetIds(ComponentName(ctx, cls))
    if (ids == null || ids.isEmpty()) return
    val views = buildViews(ctx, layout)
    mgr.updateAppWidget(ids, views)
  }

  private fun countdownText(nextAt: Long, now: Long): String {
    if (nextAt <= 0) return "—"
    val diff = nextAt - now
    if (diff <= 0) return "now"
    val totalMin = diff / 60_000
    val h = totalMin / 60
    val m = totalMin % 60
    return if (h > 0) String.format(Locale.US, "%dh %02dm", h, m) else String.format(Locale.US, "%dm", m)
  }

  private fun buildViews(ctx: Context, layout: Int): RemoteViews {
    val p = NoorWidgetStore.prefs(ctx)
    val now = System.currentTimeMillis()
    val views = RemoteViews(ctx.packageName, layout)

    // Every widget opens NOOR when tapped.
    val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
    if (launch != null) {
      val pi = PendingIntent.getActivity(
        ctx, 0, launch,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      views.setOnClickPendingIntent(android.R.id.background, pi)
    }

    when (layout) {
      R.layout.widget_next_prayer -> {
        views.setTextViewText(R.id.wHijri, p.getString("hijriLabel", "NOOR"))
        views.setTextViewText(R.id.wTitle, (p.getString("nextLabel", "Next prayer") + " in").uppercase(Locale.US))
        views.setTextViewText(R.id.wCountdown, countdownText(p.getLong("nextAt", 0L), now))
        views.setTextViewText(R.id.wAt, "at ${p.getString("nextTimeLabel", "--:--")}")
        views.setTextViewText(R.id.wCurrent, "Now: ${p.getString("currentLabel", "—")}")
      }
      R.layout.widget_today_times -> {
        views.setTextViewText(R.id.wHijri, p.getString("hijriLabel", "Today"))
        val rows = p.getString("todayRows", "")?.split(";") ?: emptyList()
        val ids = intArrayOf(R.id.wRow0, R.id.wRow1, R.id.wRow2, R.id.wRow3, R.id.wRow4, R.id.wRow5)
        for (i in ids.indices) {
          val row = rows.getOrNull(i) ?: ""
          val parts = row.split("|")
          val text = if (parts.size >= 2 && parts[1].isNotEmpty()) "${parts[0]}   ${parts[1]}" else parts.getOrElse(0) { "" }
          views.setTextViewText(ids[i], text)
        }
      }
      R.layout.widget_ramadan -> {
        views.setTextViewText(R.id.wHijri, p.getString("hijriLabel", "NOOR"))
        views.setTextViewText(R.id.wTitle, p.getString("ramadanTitle", "Ramadan"))
        views.setTextViewText(R.id.wCountdown, p.getString("ramadanSub", ""))
        views.setTextViewText(R.id.wSub, "Tap to open Ramadan")
      }
      R.layout.widget_tasbeeh -> {
        views.setTextViewText(R.id.wLabel, p.getString("tasbeehLabel", "Tasbeeh"))
        views.setTextViewText(R.id.wCount, p.getInt("tasbeehCount", 0).toString())
        val target = p.getInt("tasbeehTarget", 0)
        views.setTextViewText(R.id.wHint, if (target > 0) "target $target · tap to count" else "tap to count")

        val tap = Intent(ctx, TasbeehTapReceiver::class.java).apply {
          action = TasbeehTapReceiver.ACTION
          data = Uri.parse("noor://tasbeeh/${System.currentTimeMillis()}") // unique per update
        }
        val tapPi = PendingIntent.getBroadcast(
          ctx, 1001, tap,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        views.setOnClickPendingIntent(R.id.wTasbeehRoot, tapPi)
      }
    }
    return views
  }
}
