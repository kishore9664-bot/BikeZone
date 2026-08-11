<?php
header('Content-Type: application/json; charset=utf-8');

function bikezoneFallbackReply(string $query): string {
    $normalized = strtolower($query);

    if (preg_match('/long ride|long rides|tour|highway|distance|road trip/i', $normalized)) {
        return 'For long rides, the Royal Enfield Classic 350 is a very comfortable touring pick, while the KTM Duke 390 offers sharper performance if you want a sportier ride. For a less tiring city-to-highway mix, the Classic 350 is usually the safer long-distance recommendation.';
    }

    if (preg_match('/city|commute|daily|office|urban/i', $normalized)) {
        return 'For daily city commuting, the Honda Activa or Bajaj Pulsar are practical starts, depending on whether you prefer a scooter or a more versatile commuter bike. The Ather 450X is also a strong electric option if your priority is low running costs.';
    }

    if (preg_match('/loan|emi|finance|budget|afford|monthly/i', $normalized)) {
        return 'For a budget-friendly EMI plan, compare bikes in the ₹1.5L–₹3L range and choose one with higher mileage. A good starting point is the Bajaj Pulsar 150 or Honda Activa, both of which are strong value-for-money options. Use the EMI calculator page to get a monthly estimate based on your down payment and tenure.';
    }

    if (preg_match('/royal enfield|classic|cruiser/i', $normalized)) {
        return 'A Royal Enfield Classic 350 is a popular cruiser choice for riders who want comfort, classic styling, and dependable long-distance road presence. It usually fits well if you value retro appeal and easy highway touring.';
    }

    if (preg_match('/ktm|duke|sports/i', $normalized)) {
        return 'A KTM Duke is a strong sports-bike pick if you want aggressive styling, sharp handling, and a punchy ride. It is best suited for riders who prefer performance-first motorcycles.';
    }

    if (preg_match('/ather|electric|scooter/i', $normalized)) {
        return 'Ather electric scooters are a smart choice for urban riders who want lower running costs, smooth acceleration, and modern digital features. The Ather 450X is a strong example in the BikeZone catalog.';
    }

    return 'BikeZone can help with bike recommendations, pricing, specs, and EMI guidance. Try asking for a brand, model, budget, or loan-related question and the assistant will answer directly in this panel.';
}

function callGemini(string $apiKey, string $prompt): array {
    $endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' . urlencode($apiKey);
    $payload = json_encode([
        'contents' => [[
            'parts' => [[
                'text' => 'Answer this bike-shopping question in a concise, helpful way: ' . $prompt
            ]]
        ]]
    ]);

    $ch = curl_init($endpoint);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);

    $response = curl_exec($ch);
    $error = curl_error($ch);
    curl_close($ch);

    if ($error !== '') {
        return ['ok' => false, 'error' => $error];
    }

    $decoded = json_decode($response, true);
    $text = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? '';
    if ($text === '') {
        return ['ok' => false, 'error' => 'No Gemini content returned'];
    }

    return ['ok' => true, 'answer' => trim($text)];
}

function callOpenAI(string $apiKey, string $prompt): array {
    $payload = json_encode([
        'model' => 'gpt-4o-mini',
        'messages' => [
            ['role' => 'system', 'content' => 'You are BikeZone AI helping riders shop for bikes and parts.'],
            ['role' => 'user', 'content' => $prompt]
        ],
        'temperature' => 0.4
    ]);

    $ch = curl_init('https://api.openai.com/v1/chat/completions');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);

    $response = curl_exec($ch);
    $error = curl_error($ch);
    curl_close($ch);

    if ($error !== '') {
        return ['ok' => false, 'error' => $error];
    }

    $decoded = json_decode($response, true);
    $text = $decoded['choices'][0]['message']['content'] ?? '';
    if ($text === '') {
        return ['ok' => false, 'error' => 'No OpenAI content returned'];
    }

    return ['ok' => true, 'answer' => trim($text)];
}

$input = json_decode(file_get_contents('php://input'), true);
$query = trim($input['query'] ?? '');
$source = trim($input['source'] ?? 'BikeZone AI');

if ($query === '') {
    echo json_encode(['answer' => bikezoneFallbackReply('')]);
    exit;
}

if ($source === 'Gemini') {
    $apiKey = getenv('BIKEZONE_GEMINI_KEY') ?: getenv('GEMINI_API_KEY') ?: '';
    if ($apiKey !== '') {
        $result = callGemini($apiKey, $query);
        if ($result['ok']) {
            echo json_encode(['answer' => $result['answer']]);
            exit;
        }
    }
} elseif ($source === 'Copilot') {
    $apiKey = getenv('BIKEZONE_OPENAI_KEY') ?: getenv('OPENAI_API_KEY') ?: '';
    if ($apiKey !== '') {
        $result = callOpenAI($apiKey, $query);
        if ($result['ok']) {
            echo json_encode(['answer' => $result['answer']]);
            exit;
        }
    }
}

echo json_encode(['answer' => bikezoneFallbackReply($query)]);
