package com.familyrescue.audio

import android.media.MediaRecorder
import java.io.File

data class AudioRecording(
    val filePath: String,
    val durationMillis: Long,
    val timestamp: Long,
    val encrypted: Boolean
)

object AudioRecorderManager {

    private var mediaRecorder: MediaRecorder? = null
    private var recordingStartTime: Long = 0
    private var currentOutputFile: File? = null

    @Synchronized
    fun startRecording(outputFile: File): Boolean {
        if (mediaRecorder != null) return false

        return try {
            outputFile.parentFile?.mkdirs()
            mediaRecorder = MediaRecorder().apply {
                setAudioSource(MediaRecorder.AudioSource.MIC)
                setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                setOutputFile(outputFile.absolutePath)
                prepare()
                start()
            }
            currentOutputFile = outputFile
            recordingStartTime = System.currentTimeMillis()
            true
        } catch (_: Exception) {
            mediaRecorder?.release()
            mediaRecorder = null
            currentOutputFile = null
            false
        }
    }

    @Synchronized
    fun stopRecording(): AudioRecording? {
        val recorder = mediaRecorder ?: return null
        val outputFile = currentOutputFile
        val startedAt = recordingStartTime

        return try {
            recorder.stop()
            AudioRecording(
                filePath = outputFile?.absolutePath.orEmpty(),
                durationMillis = System.currentTimeMillis() - startedAt,
                timestamp = System.currentTimeMillis(),
                encrypted = false
            )
        } catch (_: RuntimeException) {
            null
        } finally {
            recorder.release()
            mediaRecorder = null
            currentOutputFile = null
        }
    }

    fun isRecording(): Boolean = mediaRecorder != null
}
