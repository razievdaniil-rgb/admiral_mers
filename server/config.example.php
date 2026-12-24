<?php
return [
    'dsn' => 'mysql:host=localhost;dbname=YOUR_DATABASE;charset=utf8mb4',
    'user' => 'YOUR_DATABASE_USER',
    'password' => 'YOUR_DATABASE_PASSWORD',
    'origin' => 'https://mercedes-admiral.com',
    'development' => false,
    'uploads' => dirname(__DIR__) . '/site/uploads',
    'storage' => __DIR__ . '/storage',
];
