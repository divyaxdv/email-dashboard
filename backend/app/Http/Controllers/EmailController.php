<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Google\Client;
use Google\Service\Gmail;
use App\Models\Email;

class EmailController extends Controller
{
    private function getClient()
    {
        $client = new Client();

        $client->setClientId(env('GOOGLE_CLIENT_ID'));
        $client->setClientSecret(env('GOOGLE_CLIENT_SECRET'));
        $client->setRedirectUri(env('GOOGLE_REDIRECT_URI'));

        $client->addScope('https://www.googleapis.com/auth/gmail.readonly');
        $client->addScope('https://www.googleapis.com/auth/gmail.send');

        $token = session('gmail_token');

        if (!$token) {
            throw new \Illuminate\Http\Exceptions\HttpResponseException(
                response()->json(['error' => 'Gmail not authenticated'], 401)
            );
        }

        $client->setAccessToken($token);

        return $client;
    }

    private function extractBody($payload)
    {
        $html = null;
        $plain = null;
        $this->collectBodyParts($payload, $html, $plain);
        return $html ?? $plain ?? '';
    }

    private function collectBodyParts($payload, &$html, &$plain)
    {
        $body = $payload->getBody();
        if ($body && $body->getData()) {
            $decoded = $this->base64UrlDecode($body->getData());
            if ($decoded !== false && $decoded !== '') {
                if (str_starts_with(trim($decoded), '<')) {
                    $html = $decoded;
                } else {
                    $plain = $decoded;
                }
                return;
            }
        }

        $parts = $payload->getParts();
        if (!$parts) {
            return;
        }

        foreach ($parts as $part) {
            $mimeType = $part->getMimeType() ?? '';

            if ($part->getParts()) {
                $this->collectBodyParts($part, $html, $plain);
            }

            $partBody = $part->getBody();
            if (!$partBody || !$partBody->getData()) {
                continue;
            }

            $decoded = $this->base64UrlDecode($partBody->getData());
            if ($decoded === false || $decoded === '') {
                continue;
            }

            if ($mimeType === 'text/html') {
                $html = $decoded;
            } elseif ($mimeType === 'text/plain') {
                $plain = $decoded;
            } elseif (str_starts_with($mimeType, 'text/')) {
                if (str_starts_with(trim($decoded), '<')) {
                    $html = $decoded;
                } else {
                    $plain = $decoded;
                }
            }
        }
    }

    private function base64UrlDecode($data)
    {
        if (!$data) {
            return false;
        }
        $decoded = base64_decode(str_replace(['-', '_'], ['+', '/'], $data), true);
        return $decoded !== false ? $decoded : false;
    }

    public function syncEmails(Request $request)
    {
        set_time_limit(120);

        $days = $request->input('days', 5);
        $maxThreads = min(20, (int) ($request->input('max_threads') ?? 20));

        $client = $this->getClient();
        $service = new Gmail($client);

        $query = 'newer_than:' . $days . 'd';

        $messages = $service->users_messages->listUsersMessages('me', [
            'q' => $query,
            'maxResults' => min(30, $maxThreads * 2)
        ]);

        if (!$messages->getMessages()) {
            return response()->json([
                'status' => 'No emails found'
            ]);
        }

        $syncedThreadIds = [];
        $threadCount = 0;
        foreach ($messages->getMessages() as $message) {
            if ($threadCount >= $maxThreads) {
                break;
            }
            $msg = $service->users_messages->get('me', $message->getId(), ['format' => 'full']);
            $threadId = $msg->getThreadId();

            if (!in_array($threadId, $syncedThreadIds)) {
                $syncedThreadIds[] = $threadId;
                $this->syncThread($service, $threadId);
                $threadCount++;
            }
        }

        return response()->json([
            'status' => 'Emails synced successfully'
        ]);
    }

    private function syncThread(Gmail $service, string $threadId): void
    {
        $thread = $service->users_threads->get('me', $threadId, ['format' => 'full']);
        $messages = $thread->getMessages();

        if (!$messages) {
            return;
        }

        foreach ($messages as $msg) {
            $payload = $msg->getPayload();
            $headers = $payload->getHeaders();

            $subject = '';
            $sender = '';

            foreach ($headers as $header) {
                if ($header->getName() === 'Subject') {
                    $subject = $header->getValue();
                }
                if ($header->getName() === 'From') {
                    $sender = $header->getValue();
                }
            }

            $body = $this->extractBody($payload);

            Email::updateOrCreate(
                ['message_id' => $msg->getId()],
                [
                    'thread_id' => $msg->getThreadId(),
                    'subject' => $subject,
                    'sender' => $sender,
                    'snippet' => $msg->getSnippet(),
                    'body' => $body
                ]
            );
        }
    }

    public function getEmails()
    {
        return Email::orderBy('created_at', 'desc')->get();
    }

    public function getThread($thread_id)
    {
        return Email::where('thread_id', $thread_id)
            ->orderBy('created_at', 'asc')
            ->get();
    }

    public function searchEmails(Request $request)
    {
        $query = $request->input('q');

        return Email::where('subject', 'like', "%$query%")
            ->orWhere('sender', 'like', "%$query%")
            ->orWhere('snippet', 'like', "%$query%")
            ->get();
    }

    public function replyEmail(Request $request)
    {
        $validated = $request->validate([
            'thread_id' => 'required|string',
            'to' => 'required|string',
            'subject' => 'nullable|string',
            'body' => 'required|string',
        ]);

        $subject = $validated['subject'] ?: '(no subject)';

        $client = $this->getClient();
        $service = new Gmail($client);

        $profile = $service->users->getProfile('me');
        $from = $profile->getEmailAddress();

        $to = $validated['to'];
        $body = $validated['body'];

        $subjectLine = str_starts_with(strtolower($subject), 're:') ? $subject : 'Re: ' . $subject;

        $rawMessage = "From: {$from}\r\n";
        $rawMessage .= "To: {$to}\r\n";
        $rawMessage .= "Subject: {$subjectLine}\r\n";
        $rawMessage .= "Content-Type: text/plain; charset=UTF-8\r\n";
        $rawMessage .= "\r\n";
        $rawMessage .= $body;

        $message = new \Google\Service\Gmail\Message();
        $message->setRaw(str_replace(['+', '/'], ['-', '_'], base64_encode(str_replace(["\r", "\n"], ["", "\r\n"], $rawMessage))));
        $message->setThreadId($request->input('thread_id'));

        $service->users_messages->send('me', $message);

        return response()->json(['status' => 'Reply sent successfully']);
    }
}
