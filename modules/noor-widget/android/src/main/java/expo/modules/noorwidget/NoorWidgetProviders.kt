package expo.modules.noorwidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.SystemClock

/**
 * Battery-conscious refresh loop.
 *
 * Widgets are only visible while the screen is on, so freshness comes from:
 *  - an inexact one-minute AlarmManager tick (batched by the OS),
 *  - a refresh on SCREEN_ON / BOOT_COMPLETED (WidgetBootReceiver),
 *  - an immediate refresh whenever state changes (NoorWidgetModule).
 * No wakelocks, no services.
 */
object WidgetRefresher {
  private const val REQ = 20401

  fun arm(ctx: Context) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val pi = PendingIntent.getBroadcast(
      ctx, REQ, Intent(ctx, WidgetTickReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    // Inexact repeating: the OS batches these — cheap on the battery.
    am.setInexactRepeating(
      AlarmManager.ELAPSED_REALTIME,
      SystemClock.elapsedRealtime() + 60_000,
      60_000,
      pi,
    )
  }

  fun disarm(ctx: Context) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val pi = PendingIntent.getBroadcast(
      ctx, REQ, Intent(ctx, WidgetTickReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    am.cancel(pi)
  }
}

class WidgetTickReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    WidgetRenderer.refreshAll(context)
  }
}

/** Boot / app-update / screen-on: re-arm the tick and redraw immediately. */
class WidgetBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> {
        WidgetRefresher.arm(context)
        WidgetRenderer.refreshAll(context)
      }
      Intent.ACTION_SCREEN_ON -> WidgetRenderer.refreshAll(context)
    }
  }
}

/** Tap on the Tasbeeh widget: count + redraw. */
class TasbeehTapReceiver : BroadcastReceiver() {
  companion object {
    const val ACTION = "expo.modules.noorwidget.ACTION_TASBEEH_TAP"
  }

  override fun onReceive(context: Context, intent: Intent) {
    NoorWidgetStore.incrementTasbeeh(context)
    WidgetRenderer.refreshAll(context)
  }
}

// ---- The four home-screen widgets ----

abstract class BaseWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
    WidgetRefresher.arm(context)
    WidgetRenderer.refreshAll(context)
  }
}

class NextPrayerWidget : BaseWidget()
class TodayTimesWidget : BaseWidget()
class RamadanWidget : BaseWidget()
class TasbeehWidget : BaseWidget()
