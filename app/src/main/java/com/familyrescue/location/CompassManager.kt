package com.familyrescue.location

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager

data class CompassReading(
    val azimuth: Float,
    val timestamp: Long
)

object CompassManager : SensorEventListener {

    private var sensorManager: SensorManager? = null
    private var rotationSensor: Sensor? = null
    private var currentAzimuth: Float = 0f
    private var isListening = false
    private var listener: ((CompassReading) -> Unit)? = null

    fun initialize(context: Context) {
        sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        rotationSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    }

    fun startListening(listener: (CompassReading) -> Unit): Boolean {
        val manager = sensorManager ?: return false
        val sensor = rotationSensor ?: return false
        this.listener = listener
        isListening = manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL)
        return isListening
    }

    fun stopListening() {
        sensorManager?.unregisterListener(this)
        isListening = false
        listener = null
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (!isListening || event == null) return

        val rotationMatrix = FloatArray(16)
        SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
        val orientation = FloatArray(3)
        SensorManager.getOrientation(rotationMatrix, orientation)
        currentAzimuth = ((Math.toDegrees(orientation[0].toDouble()) + 360.0) % 360.0).toFloat()
        listener?.invoke(CompassReading(currentAzimuth, System.currentTimeMillis()))
    }

    fun setListener(listener: ((CompassReading) -> Unit)?) {
        this.listener = listener
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
