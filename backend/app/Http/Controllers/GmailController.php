<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Google\Client;

class GmailController extends Controller
{
    private function getClient()
    {
        $client = new Client();

        $client->setClientId(env('GOOGLE_CLIENT_ID'));
        $client->setClientSecret(env('GOOGLE_CLIENT_SECRET'));
        $client->setRedirectUri(env('GOOGLE_REDIRECT_URI'));

        $client->addScope('https://www.googleapis.com/auth/gmail.readonly');
        $client->addScope('https://www.googleapis.com/auth/gmail.send');

        $client->setAccessType('offline');
        $client->setPrompt('consent');

        return $client;
    }

    public function redirectToGoogle()
    {
        $client = $this->getClient();
        return redirect()->away($client->createAuthUrl());
    }

    public function handleGoogleCallback(Request $request)
    {
        $client = $this->getClient();

        $token = $client->fetchAccessTokenWithAuthCode($request->code);

        if (isset($token['error'])) {
            return redirect('http://localhost:5173/?error=oauth_failed');
        }

        $client->setAccessToken($token);

        $key = Str::random(64);
        Cache::put("gmail_auth_{$key}", $token, now()->addMinutes(5));

        return redirect('http://localhost:5173/dashboard?auth_key=' . $key);
    }

    public function exchangeKey(Request $request)
    {
        $key = $request->query('key');
        if (!$key) {
            return response()->json(['error' => 'Missing key'], 400);
        }

        $token = Cache::pull("gmail_auth_{$key}");
        if (!$token) {
            return response()->json(['error' => 'Invalid or expired key'], 400);
        }

        session(['gmail_token' => $token]);

        return response()->json(['success' => true]);
    }
}
