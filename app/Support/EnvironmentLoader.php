<?php

namespace App\Support;

use CodeIgniter\Config\DotEnv;

/**
 * Loads .env values when the hosting provider disables putenv().
 */
final class EnvironmentLoader extends DotEnv
{
    protected function setVariable(string $name, string $value = '')
    {
        if (empty($_ENV[$name])) {
            $_ENV[$name] = $value;
        }

        if (empty($_SERVER[$name])) {
            $_SERVER[$name] = $value;
        }
    }
}
