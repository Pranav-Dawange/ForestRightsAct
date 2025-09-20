"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Search } from "lucide-react"
import { useI18n } from "@/components/i18n-provider"
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition"

interface VoiceSearchProps {
  onSearch: (query: string) => void
}

export function VoiceSearch({ onSearch }: VoiceSearchProps) {
  const { t } = useI18n()
  const [searchQuery, setSearchQuery] = useState("")
  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition()

  useEffect(() => {
    if (transcript && !listening) {
      setSearchQuery(transcript)
      onSearch(transcript)
    }
  }, [transcript, listening, onSearch])

  const startListening = () => {
    if (!listening) {
      resetTranscript()
      SpeechRecognition.startListening({ continuous: false, interimResults: false, language: "en-US" })
    }
  }

  const stopListening = () => {
    if (listening) {
      SpeechRecognition.stopListening()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim())
    }
  }

  return (
    <div className="flex items-center gap-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search villages, claims, or IDs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64 pr-10 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20"
          />
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
            aria-label="Search"
          >
            <Search className="h-3 w-3" />
          </Button>
        </div>

        {browserSupportsSpeechRecognition && (
          <Button
            type="button"
            size="icon"
            variant={listening ? "default" : "outline"}
            onClick={listening ? stopListening : startListening}
            className={`h-9 w-9 ${listening ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" : ""}`}
            aria-label={listening ? "Stop voice search" : "Start voice search"}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
        )}
      </form>

      {listening && (
        <Badge variant="secondary" className="animate-pulse">
          Listening...
        </Badge>
      )}
    </div>
  )
}
