<?php
declare(strict_types=1);

$database = new PDO('sqlite::memory:');
$database->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$database->exec('CREATE TABLE users (username TEXT, password_hash TEXT, role TEXT)');
$seed = $database->prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)');
$seed->execute(['admin', hash('sha256', random_bytes(32)), 'admin']);
$seed->execute(['amina', hash('sha256', random_bytes(32)), 'customer']);

$message = '';
$isAdmin = false;
$username = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = (string) ($_POST['username'] ?? '');
    $password = (string) ($_POST['password'] ?? '');
    $passwordHash = hash('sha256', $password);

    try {
        // Deliberately unsafe for this isolated training lab: user input is
        // concatenated into SQL so learners can discover and exploit SQLi.
        $query = "SELECT username, role FROM users WHERE username = '$username' AND password_hash = '$passwordHash' LIMIT 1";
        $user = $database->query($query)->fetch(PDO::FETCH_ASSOC);

        if ($user && $user['role'] === 'admin') {
            $isAdmin = true;
        } else {
            $message = 'Identifiants invalides.';
        }
    } catch (PDOException $exception) {
        // The database error is intentionally visible as a learning clue.
        $message = 'Erreur SQL : ' . $exception->getMessage();
    }
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Connexion — Sidick Market</title>
    <style>
        :root { color-scheme: light; font-family: system-ui, sans-serif; background: #f2f5f8; color: #162333; }
        body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1rem; }
        main { width: min(100%, 27rem); background: white; border: 1px solid #d8e0e8; border-radius: 1rem; padding: 2rem; box-shadow: 0 1rem 3rem #16324a12; }
        h1 { margin-top: 0; font-size: 1.6rem; }
        p { line-height: 1.55; }
        label { display: block; margin: 1rem 0 .35rem; font-weight: 650; }
        input { box-sizing: border-box; width: 100%; padding: .7rem; border: 1px solid #8796a5; border-radius: .45rem; font: inherit; }
        button { width: 100%; margin-top: 1.25rem; padding: .75rem; border: 0; border-radius: .45rem; background: #135c48; color: white; font: inherit; font-weight: 700; cursor: pointer; }
        .notice { padding: .75rem; border-radius: .45rem; background: #edf4f7; overflow-wrap: anywhere; }
        .flag { font-family: ui-monospace, monospace; font-weight: 700; }
    </style>
</head>
<body>
<main>
    <?php if ($isAdmin): ?>
        <h1>Espace administration</h1>
        <p>Bienvenue dans l’espace de gestion de Sidick Market.</p>
        <p class="notice">Flag : <span class="flag"><?= escape((string) (getenv('FLAG') ?: 'Flag indisponible : variable FLAG absente.')) ?></span></p>
    <?php else: ?>
        <h1>Sidick Market</h1>
        <p>Connectez-vous pour gérer la boutique.</p>
        <?php if ($message !== ''): ?><p class="notice" role="alert"><?= escape($message) ?></p><?php endif; ?>
        <form method="post">
            <label for="username">Nom d’utilisateur</label>
            <input id="username" name="username" autocomplete="username" value="<?= escape($username) ?>" required>
            <label for="password">Mot de passe</label>
            <input id="password" name="password" type="password" autocomplete="current-password" required>
            <button type="submit">Se connecter</button>
        </form>
    <?php endif; ?>
</main>
</body>
</html>
