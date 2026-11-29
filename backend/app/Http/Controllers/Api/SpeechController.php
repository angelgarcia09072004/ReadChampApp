<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class SpeechController extends Controller
{
    public function evaluate(Request $request)
    {
        $request->validate([
            'audio' => 'required|file|max:10240',
            'target_sentence' => 'required|string',
        ]);

        $audioFile = $request->file('audio');
        $targetSentence = $request->input('target_sentence');
        $apiKey = env('GROQ_API_KEY');

        if (!$apiKey) {
            return response()->json([
                'status' => 'unclear',
                'message' => 'Speech service is not configured yet. Please try again.',
            ], 200);
        }

        try {
            $response = Http::withToken($apiKey)
                ->withOptions(['verify' => !app()->environment('local')])
                ->timeout(20)
                ->attach(
                    'file',
                    file_get_contents($audioFile->getRealPath()),
                    $audioFile->getClientOriginalName() ?: 'speech.m4a'
                )
                ->post('https://api.groq.com/openai/v1/audio/transcriptions', [
                    'model' => 'whisper-large-v3-turbo',
                    'language' => 'en',
                    'response_format' => 'verbose_json',
                ]);

            if (!$response->successful()) {
                return response()->json([
                    'status' => 'unclear',
                    'message' => 'Could not hear clearly. Please try again!',
                ], 200);
            }

            $data = $response->json();
            $transcript = trim($data['text'] ?? '');
            $segments = $data['segments'] ?? [];

            // Noise / quiet / unclear audio detection -> Try Again (no heart lost!)
            $firstSegment = $segments[0] ?? null;
            $noSpeechProb = $firstSegment['no_speech_prob'] ?? 0;
            $avgLogProb = $firstSegment['avg_logprob'] ?? 0;

            if (empty($transcript) || $noSpeechProb > 0.6 || $avgLogProb < -1.1) {
                return response()->json([
                    'status' => 'unclear',
                    'transcript' => $transcript,
                    'message' => 'It was too quiet, noisy, or unclear. Please try again!',
                ]);
            }

            // Compare spoken words against target sentence
            $normalize = function ($str) {
                $clean = strtolower(preg_replace('/[^a-z0-9\s]/i', '', $str));
                return array_values(array_filter(explode(' ', trim($clean))));
            };

            $targetWords = $normalize($targetSentence);
            $spokenWords = $normalize($transcript);

            if (count($spokenWords) === 0) {
                return response()->json([
                    'status' => 'unclear',
                    'message' => 'We could not hear any words. Please try again!',
                ]);
            }

            $matched = 0;
            foreach ($targetWords as $word) {
                if (in_array($word, $spokenWords)) {
                    $matched++;
                }
            }

            $accuracy = count($targetWords) > 0 ? ($matched / count($targetWords)) : 0;

            if ($accuracy >= 0.7) {
                return response()->json([
                    'status' => 'correct',
                    'transcript' => $transcript,
                    'accuracy' => round($accuracy * 100),
                    'message' => 'Great reading!',
                ]);
            }

            return response()->json([
                'status' => 'incorrect',
                'transcript' => $transcript,
                'accuracy' => round($accuracy * 100),
                'message' => 'Almost! Listen to the sentence and try again.',
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'unclear',
                'message' => 'Connection or audio issue. Please try again!',
            ], 200);
        }
    }
}
