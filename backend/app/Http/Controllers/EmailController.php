<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Google\Client;
use Google\Service\Gmail;
use App\Models\Email;
use App\Models\Attachment;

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
            $receiver = '';

            foreach ($headers as $header) {
                if ($header->getName() === 'Subject') {
                    $subject = $header->getValue();
                }
                if ($header->getName() === 'From') {
                    $sender = $header->getValue();
                }
                if ($header->getName() === 'To') {
                    $receiver = $header->getValue();
                }
            }

            $body = $this->extractBody($payload);

            $email = Email::updateOrCreate(
                ['message_id' => $msg->getId()],
                [
                    'thread_id' => $msg->getThreadId(),
                    'subject' => $subject,
                    'sender' => $sender,
                    'receiver' => $receiver,
                    'snippet' => $msg->getSnippet(),
                    'body' => $body
                ]
            );

            $email->attachments()->delete();
            foreach ($this->collectAttachments($payload, $msg->getId()) as $att) {
                $email->attachments()->create($att);
            }
        }
    }

    private function collectAttachments($payload, string $messageId): array
    {
        $attachments = [];
        $this->collectAttachmentParts($payload, $messageId, $attachments);
        return $attachments;
    }

    private function collectAttachmentParts($payload, string $messageId, array &$attachments): void
    {
        $parts = $payload->getParts();
        if (!$parts) {
            return;
        }

        foreach ($parts as $part) {
            $partBody = $part->getBody();
            $attachmentId = $partBody ? $partBody->getAttachmentId() : null;

            if ($attachmentId) {
                $attachments[] = [
                    'message_id' => $messageId,
                    'attachment_id' => $attachmentId,
                    'filename' => $part->getFilename() ?: 'attachment',
                    'mime_type' => $part->getMimeType(),
                    'size' => $partBody ? (int) ($partBody->getSize() ?? 0) : 0,
                ];
            }

            if ($part->getParts()) {
                $this->collectAttachmentParts($part, $messageId, $attachments);
            }
        }
    }

    public function getEmails()
    {
        return Email::orderBy('created_at', 'desc')->get();
    }

    public function getThread($thread_id)
    {
        return Email::with('attachments')
            ->where('thread_id', $thread_id)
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
            'body' => 'nullable|string',
            'attachments' => 'nullable|array',
            'attachments.*' => 'file|max:10240',
        ]);

        $subject = ($validated['subject'] ?? '') ?: '(no subject)';

        $client = $this->getClient();
        $service = new Gmail($client);

        $profile = $service->users->getProfile('me');
        $from = $profile->getEmailAddress();

        $to = $validated['to'];
        $body = $validated['body'] ?? '';
        $attachments = $validated['attachments'] ?? [];

        $subjectLine = str_starts_with(strtolower($subject), 're:') ? $subject : 'Re: ' . $subject;

        $boundary = '----=_Part_' . uniqid();
        $rawMessage = "From: {$from}\r\n";
        $rawMessage .= "To: {$to}\r\n";
        $rawMessage .= "Subject: {$subjectLine}\r\n";
        $rawMessage .= "MIME-Version: 1.0\r\n";

        if (count($attachments) > 0) {
            $rawMessage .= "Content-Type: multipart/mixed; boundary=\"{$boundary}\"\r\n\r\n";
            $rawMessage .= "--{$boundary}\r\n";
            $rawMessage .= "Content-Type: text/plain; charset=UTF-8\r\n\r\n";
            $rawMessage .= $body . "\r\n";
            foreach ($attachments as $file) {
                $rawMessage .= "--{$boundary}\r\n";
                $rawMessage .= "Content-Type: " . ($file->getMimeType() ?: 'application/octet-stream') . "; name=\"" . addslashes($file->getClientOriginalName()) . "\"\r\n";
                $rawMessage .= "Content-Transfer-Encoding: base64\r\n";
                $rawMessage .= "Content-Disposition: attachment; filename=\"" . addslashes($file->getClientOriginalName()) . "\"\r\n\r\n";
                $rawMessage .= chunk_split(base64_encode($file->get())) . "\r\n";
            }
            $rawMessage .= "--{$boundary}--";
        } else {
            $rawMessage .= "Content-Type: text/plain; charset=UTF-8\r\n\r\n";
            $rawMessage .= $body;
        }

        $message = new \Google\Service\Gmail\Message();
        $message->setRaw(str_replace(['+', '/'], ['-', '_'], base64_encode(str_replace(["\r", "\n"], ["", "\r\n"], $rawMessage))));
        $message->setThreadId($request->input('thread_id'));

        $service->users_messages->send('me', $message);

        return response()->json(['status' => 'Reply sent successfully']);
    }

    public function downloadAttachment(string $messageId, string $attachmentId)
    {
        $client = $this->getClient();
        $service = new Gmail($client);

        $attachment = $service->users_messages_attachments->get('me', $messageId, $attachmentId);
        $data = $attachment->getData();
        if (!$data) {
            abort(404, 'Attachment not found');
        }

        $content = base64_decode(str_replace(['-', '_'], ['+', '/'], $data));
        if ($content === false) {
            abort(500, 'Failed to decode attachment');
        }

        $email = Email::where('message_id', $messageId)->first();
        $att = $email?->attachments()->where('attachment_id', $attachmentId)->first();
        $filename = $att?->filename ?: 'attachment';

        return response($content)
            ->header('Content-Type', $att?->mime_type ?? 'application/octet-stream')
            ->header('Content-Disposition', 'attachment; filename="' . addslashes($filename) . '"');
    }
}
