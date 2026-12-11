import { useEffect, useId, useRef, useState } from 'react'

export default function SpeechRecognition({
  value,
  onChange,
  onListeningChange,
  disabled = false,
  label = 'Transcript',
}) {
  const [transcript, setTranscript] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)
  const inputId = useId()
  const text = value ?? transcript
  const updateText = onChange ?? setTranscript

  function updateListening(active) {
    setListening(active)
    onListeningChange?.(active)
  }

  function startListening() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setError('Speech recognition is unavailable in this browser. You can type instead.')
      return
    }
    if (recognitionRef.current) return

    setError('')
    const recognition = new Recognition()
    recognition.lang = 'en-IN'
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event) => {
      const dictatedText = Array.from(event.results, (result) => result[0].transcript).join(' ')
      updateText([text.trim(), dictatedText.trim()].filter(Boolean).join(' '))
    }
    recognition.onerror = (event) => {
      setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone access was denied. You can type instead.'
        : 'Dictation stopped. You can restart it or type instead.')
    }
    recognition.onend = () => {
      recognitionRef.current = null
      updateListening(false)
    }

    recognitionRef.current = recognition
    updateListening(true)
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      updateListening(false)
      setError('Could not start dictation. You can type instead.')
    }
  }

  useEffect(() => () => {
    const recognition = recognitionRef.current
    if (recognition) {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      recognition.abort()
    }
  }, [])

  return (
    <div>
      <p role="status">{listening ? 'Dictation active' : 'Microphone idle'}</p>
      <div className="speech-controls">
        <button type="button" onClick={startListening} disabled={disabled || listening}>Start dictation</button>
        <button type="button" onClick={() => recognitionRef.current?.stop()} disabled={!listening}>Stop</button>
        <button type="button" onClick={() => {
          updateText('')
          setError('')
        }} disabled={disabled || listening}>Clear</button>
      </div>
      <label htmlFor={inputId}>{label}</label>
      <textarea
        id={inputId}
        className="speech-transcript"
        value={text}
        onChange={(event) => updateText(event.target.value)}
        readOnly={disabled || listening}
        placeholder="Type or dictate your answer…"
      />
      {error && <p className="speech-error" role="alert">{error}</p>}
    </div>
  )
}
