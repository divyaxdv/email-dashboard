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

        $token = session('gmail_token');

        if (!$token) {
            abort(401, 'Gmail not authenticated');
        }

        $client->setAccessToken($token);

        return $client;
    }

    public function syncEmails(Request $request)
    {
        $days = $request->input('days', 5);

        $client = $this->getClient();
        $service = new Gmail($client);

        $query = 'newer_than:' . $days . 'd';

        $messages = $service->users_messages->listUsersMessages('me', [
            'q' => $query,
            'maxResults' => 10
        ]);

        if (!$messages->getMessages()) {
            return response()->json([
                'status' => 'No emails found'
            ]);
        }

        foreach ($messages->getMessages() as $message) {

            $msg = $service->users_messages->get('me', $message->getId());

            $headers = $msg->getPayload()->getHeaders();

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

            Email::updateOrCreate(
                ['message_id' => $msg->getId()],
                [
                    'thread_id' => $msg->getThreadId(),
                    'subject' => $subject,
                    'sender' => $sender,
                    'snippet' => $msg->getSnippet(),
                ]
            );
        }

        return response()->json([
            'status' => 'Emails synced successfully'
        ]);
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
}
