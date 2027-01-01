package com.familyrescue.security

/**
 * Base64 صافٍ بلا اعتماد على android.util حتى تُختبر التجزئة على JVM.
 * متوافق مع Base64.NO_WRAP المستخدم في الإصدارات السابقة.
 */
internal object Base64Codec {
    private const val ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    private val reverse = IntArray(256) { -1 }.also { table ->
        ALPHABET.forEachIndexed { index, char -> table[char.code] = index }
    }

    fun encode(input: ByteArray): String {
        val out = StringBuilder((input.size + 2) / 3 * 4)
        var i = 0
        while (i < input.size) {
            val remaining = input.size - i
            val a = input[i].toInt() and 0xff
            val b = if (remaining > 1) input[i + 1].toInt() and 0xff else 0
            val c = if (remaining > 2) input[i + 2].toInt() and 0xff else 0
            out.append(ALPHABET[a ushr 2])
            out.append(ALPHABET[((a and 3) shl 4) or (b ushr 4)])
            out.append(if (remaining > 1) ALPHABET[((b and 15) shl 2) or (c ushr 6)] else '=')
            out.append(if (remaining > 2) ALPHABET[c and 63] else '=')
            i += 3
        }
        return out.toString()
    }

    fun decode(value: String): ByteArray {
        require(value.length % 4 == 0) { "Invalid base64 length" }
        if (value.isEmpty()) return ByteArray(0)
        val padding = when {
            value.endsWith("==") -> 2
            value.endsWith("=") -> 1
            else -> 0
        }
        val out = ByteArray(value.length / 4 * 3 - padding)
        var inputIndex = 0
        var outputIndex = 0
        while (inputIndex < value.length) {
            val chars = CharArray(4) { value[inputIndex + it] }
            val numbers = IntArray(4) { index ->
                val char = chars[index]
                require(char.code < 256) { "Invalid base64 character" }
                if (char == '=') 0 else reverse[char.code].also {
                    require(it >= 0) { "Invalid base64 character" }
                }
            }
            val triple = (numbers[0] shl 18) or (numbers[1] shl 12) or
                (numbers[2] shl 6) or numbers[3]
            if (outputIndex < out.size) out[outputIndex++] = (triple ushr 16).toByte()
            if (outputIndex < out.size) out[outputIndex++] = (triple ushr 8).toByte()
            if (outputIndex < out.size) out[outputIndex++] = triple.toByte()
            inputIndex += 4
        }
        return out
    }
}
