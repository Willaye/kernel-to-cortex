# Chapter 70: Modern PHP and Laravel

PHP has a reputation problem. Many developers still picture it as the language of messy 2005 code: SQL mixed with HTML, no types, functions with random argument orders and websites full of security holes. That picture is twenty years out of date. Modern PHP has strict types, enums, readonly classes, attributes, a first-class package manager and a fast engine with a JIT compiler. PHP still runs a very large share of the public web, through WordPress, Drupal, Magento, MediaWiki (the software behind Wikipedia) and thousands of custom apps, and **Laravel** has become one of the most productive web frameworks in any language.

For you this matters in three practical ways. First, freelance and agency work: a large number of client projects in Pakistan and abroad are WordPress sites or Laravel apps, and a developer who can read and extend them wins work that others turn down. Second, Laravel teaches a "batteries included" style that is different from NestJS, where you pick every piece yourself. Seeing both makes you better at designing either. Third, Laravel is a fast way to ship a complete product alone: authentication, queues, email, scheduled jobs, file storage, testing and an admin-friendly UI all come from one framework with one set of conventions.

This chapter starts with the PHP language itself, from the first `echo` to enums and property hooks. It then covers Composer and the PSR standards, and spends most of its length on Laravel: routing, controllers, Eloquent, migrations, validation, Blade, Sanctum authentication, queues, events, testing and Artisan. It ends with Livewire and Inertia, deployment, a careful comparison with NestJS, and a complete online store API.

**What you will learn in this chapter**

- Why PHP was created, how it grew, and what changed in PHP 7 and PHP 8
- How to install PHP 8, run scripts, use the built-in server, and how PHP-FPM serves real traffic
- PHP syntax and types: strict types, union and nullable types, arrays, `match`, named arguments, closures and the pipe operator
- Classes, constructor promotion, interfaces, traits, enums, readonly classes, property hooks and attributes
- Exceptions and errors, null safety operators, and PHP's memory model
- Concurrency in PHP: the shared-nothing request model, Fibers, Octane and queues
- Composer, `composer.json`, autoloading and the PSR standards
- Testing with PHPUnit and Pest, and code quality with PHPStan and Pint
- Laravel from first route to production: controllers, the service container, Eloquent, migrations, validation, API resources, Blade, Sanctum, policies, queues, events, the scheduler and Artisan
- Livewire and Inertia for full-stack apps
- How to deploy Laravel with Nginx and PHP-FPM, Docker, Forge or Laravel Cloud
- How PHP and Laravel compare with TypeScript and NestJS, Python and FastAPI, and Dart
- A complete online store API with products, carts, orders, stock, queued emails and tests

> **Analogy:** Think of a large, well-run **hotel**. Every guest who arrives gets a freshly cleaned room, and when they leave, the room is wiped clean again: nothing from one guest is left for the next. That is how PHP handles each web request. The **front desk** reads the guest's booking and sends them to the right department: that is Laravel's router. Each **department** (restaurant, laundry, spa) does one kind of work: those are controllers. The **guest register** in the back office records who stayed where and what they paid: that is Eloquent talking to the database. The **night shift** does slow jobs while guests sleep, such as laundry and invoices: that is the queue. The **announcement board** tells every department "a VIP has checked in" so each can react: that is the event system. We will come back to this hotel throughout the chapter.

## 70.1 Why PHP exists: the problem and a short history

In the early 1990s a web page was a static file. If you wanted a page to change, such as a visitor counter or a guest book, you wrote a **CGI** program in C or Perl. The web server started a new process for every request, the program printed HTML to standard output, and the server sent that output to the browser. It worked, but writing HTML from C with `printf` was slow and painful, and every small change needed a recompile.

> **The problem it solved:** In 1994 **Rasmus Lerdorf** wrote a set of small C programs to track visits to his online CV. He called them **Personal Home Page Tools** and released them in 1995. The key idea was to put small pieces of code *inside* an HTML page, so a web designer could add a little logic without writing a whole program. In 1997 two Israeli developers, **Andi Gutmans** and **Zeev Suraski**, rewrote the parser, and PHP 3 was released in 1998 with the new recursive name "PHP: Hypertext Preprocessor". They then wrote a new engine, the **Zend Engine**, which powered PHP 4 in 2000. PHP 5 in 2004 brought a real object model. Because PHP was free, simple and installed by almost every cheap web host, it became the default language of the early web.

PHP's early success had a cost. The language grew by adding functions as people needed them, so names and argument orders were inconsistent (`str_replace` versus `strpos`, `array_map($fn, $array)` versus `array_filter($array, $fn)`). Some early features were dangerous. Beginners learned from copy-and-paste tutorials that built SQL by joining strings. This is where PHP's bad reputation came from.

> **From the past:** Early PHP had a setting called **`register_globals`**. When it was on, every query string and form field became a global variable automatically, so `?admin=1` in the URL created a variable `$admin` with the value `1`. A script that checked `if ($admin)` without first setting `$admin` itself could be bypassed by anyone who added `admin=1` to the address. Countless sites were broken into this way. PHP 4.2 turned the setting off by default in 2002, and PHP 5.4 removed it completely in 2012. The lesson still applies to every framework: never let request data flow into your program's state unless you have named and validated each field. Laravel's mass-assignment protection, which you will meet in section 70.8, exists for the same reason.

The next big story was speed. By 2010 PHP ran some of the largest sites on the internet, and they were paying for huge numbers of servers.

> **From the past:** In February 2010 **Facebook** announced **HipHop for PHP**, a tool that translated its PHP code into C++ and compiled it into one large binary. Facebook said it cut CPU use on its web servers by about half. HipHop was later replaced by **HHVM**, a virtual machine with a just-in-time (JIT) compiler, and Facebook then created **Hack**, a PHP dialect with static types. The pressure from HHVM pushed the PHP core team to rewrite the engine's internal data structures in a project called **PHPNG** (PHP Next Generation), led by **Dmitry Stogov** and others at Zend. The result was **PHP 7.0** in December 2015, which ran many real apps such as WordPress about twice as fast as PHP 5.6 and used much less memory. The lesson: competition and measurement, not rewrites from scratch, gave PHP its biggest speed-up.

There was never a PHP 6. Work on a PHP 6 with built-in Unicode strings started in the mid-2000s, ran into performance and complexity problems, and was abandoned around 2010. Several books titled "PHP 6" had already been printed. When the next major version was ready, the core developers voted in 2014 to call it PHP 7 to avoid confusion.

PHP 8.0 (November 2020) added the JIT compiler, union types, named arguments, attributes, the `match` expression and the nullsafe operator. Each yearly release since then has added more:

| Version | Year | Main additions |
|---|---|---|
| 8.0 | 2020 | JIT, union types, named arguments, attributes, `match`, `?->`, constructor promotion |
| 8.1 | 2021 | Enums, readonly properties, Fibers, `never` type, first-class callable syntax |
| 8.2 | 2022 | Readonly classes, `true`/`false`/`null` as types, DNF types |
| 8.3 | 2023 | Typed class constants, `#[\Override]`, `json_validate()` |
| 8.4 | 2024 | Property hooks, asymmetric visibility, `new` without brackets in chains |
| 8.5 | 2025 | Pipe operator `\|>`, "clone with", the URI extension, `array_first()`/`array_last()` |
| 8.6 | 2026 | Partial function application, `clamp()`, readonly property defaults |

PHP 8.6 was released on 19 November 2026. Laravel 13, the current major version of Laravel, was released on 17 March 2026 and needs PHP 8.3 or newer. This chapter uses PHP 8.5 syntax, which every current host supports, and points out 8.6 features where they help.

> **Key idea:** "Modern PHP" means PHP 8 with `declare(strict_types=1)`, typed properties and return types, Composer packages, PSR-4 autoloading, a framework such as Laravel or Symfony, a static analyser such as PHPStan, and automated tests. Code written this way looks much closer to TypeScript than to the PHP of 2005.

> **In one line:** PHP began as a way to put small bits of code inside HTML pages, and it has grown into a typed, fast, general web language with a yearly release cycle.

## 70.2 Installing PHP and your first program

### Installing PHP and Composer

You need two tools: the **PHP interpreter** (the `php` command) and **Composer**, PHP's package manager. The Laravel team runs a script at `php.new` that installs PHP, Composer and the Laravel installer in one step on Linux, macOS or Windows:

```bash
# Linux (macOS: replace "linux" with "mac"). Installs PHP 8.5, Composer and the Laravel installer.
/bin/bash -c "$(curl -fsSL https://php.new/install/linux/8.5)"

# Restart the terminal, then check the versions.
php -v
composer -V
laravel --version
```

On Ubuntu you can also use the system packages. Ubuntu's own PHP version may be older than the newest release. Many teams add the well-known `ondrej/php` PPA to get current versions:

```bash
sudo add-apt-repository ppa:ondrej/php
sudo apt update
# The CLI, FPM for web servers, and common extensions Laravel needs.
sudo apt install php8.5-cli php8.5-fpm php8.5-mbstring php8.5-xml php8.5-curl \
  php8.5-sqlite3 php8.5-pgsql php8.5-zip php8.5-intl php8.5-bcmath
php -m        # list the loaded extensions
php --ini     # show which php.ini files are loaded
```

On macOS and Windows, **Laravel Herd** is a desktop app that installs PHP, Nginx and Composer and serves every project in its folder at `project-name.test`. If you prefer containers, the official Docker image needs nothing on your machine:

```bash
docker run --rm -it php:8.5-cli php -a     # an interactive PHP shell inside a container
```

### Extensions and php.ini

PHP is a small core plus **extensions**, written in C, that add features: `pdo_pgsql` talks to PostgreSQL, `mbstring` handles multi-byte (Unicode) strings, `intl` formats numbers and dates for a locale, `opcache` caches compiled code. Laravel needs a handful of them, and the commands above install the common ones.

`php.ini` is PHP's configuration file. The settings you will change most often:

```ini
; php.ini (production values)
memory_limit = 256M          ; maximum memory one request may use
max_execution_time = 30      ; seconds before a web request is killed
upload_max_filesize = 20M    ; largest single uploaded file
post_max_size = 25M          ; largest whole request body; must be >= upload_max_filesize
display_errors = Off         ; never show errors to visitors in production
log_errors = On              ; write them to the log instead
date.timezone = Asia/Karachi
opcache.enable = 1           ; keep compiled bytecode in memory between requests
opcache.validate_timestamps = 0  ; do not check files for changes (reset OPcache on deploy)
```

The CLI and FPM usually have separate `php.ini` files. `php --ini` shows the CLI one. If a setting works in the terminal but not in the browser, you edited the wrong file.

### Your first program

A PHP file starts with the opening tag `<?php`. In a file that contains only PHP, leave out the closing tag `?>`, because any space or newline after it would be sent to the browser as output.

```php
<?php
// hello.php
declare(strict_types=1);   // turn off silent type conversion for function calls in this file

$name = $argv[1] ?? 'world';     // first command-line argument, or a default
echo "Hello, {$name}!" . PHP_EOL;  // . joins strings; PHP_EOL is the newline for this OS
```

```bash
php hello.php            # Hello, world!
php hello.php Willaye    # Hello, Willaye!
php -a                   # interactive shell: try expressions line by line
php -r 'echo 2 ** 10, PHP_EOL;'   # run one line of code: 1024
```

### PHP in a web page

PHP was designed to be mixed with HTML. This is how classic PHP pages work, and it is still how templates work underneath:

```php
<?php
// public/index.php
declare(strict_types=1);

$products = [
    ['name' => 'Lawn suit', 'price' => 3499],
    ['name' => 'Silk dupatta', 'price' => 1299],
];
?>
<!doctype html>
<html lang="en">
<body>
  <h1>Today's deals</h1>
  <ul>
    <?php foreach ($products as $p): ?>
      <!-- htmlspecialchars escapes < > & " so user text cannot inject HTML -->
      <li><?= htmlspecialchars($p['name']) ?>: Rs <?= number_format($p['price']) ?></li>
    <?php endforeach; ?>
  </ul>
</body>
</html>
```

`<?= ... ?>` is a short form of `<?php echo ... ?>`. The `foreach (...):` and `endforeach;` form is easier to read inside HTML than curly braces. Run it with PHP's **built-in development server**:

```bash
php -S localhost:8000 -t public    # serve the public/ folder at http://localhost:8000
```

> **Warning:** The built-in server handles one request at a time and is meant only for development. Never put it on the internet. Production PHP runs behind Nginx or Caddy with PHP-FPM or FrankenPHP, as section 70.10 shows.

### How PHP serves real traffic: PHP-FPM

In production, Nginx does not run PHP itself. It passes each `.php` request over a socket to **PHP-FPM** (FastCGI Process Manager). FPM keeps a pool of PHP worker processes ready. Each worker handles one request at a time from start to finish, then cleans up and takes the next.

```text
  Browser
     │  HTTPS
     ▼
  Nginx  ── static files (CSS, images) served directly
     │  FastCGI over a Unix socket
     ▼
  PHP-FPM master process
     ├── worker 1  ── handles request A, then forgets everything
     ├── worker 2  ── handles request B
     ├── worker 3  ── idle, waiting
     └── ...       (pm.max_children limits how many)
     │
     ▼
  PostgreSQL / MySQL / Redis
```

The engine compiles each PHP file to **opcodes** (bytecode for the Zend virtual machine). **OPcache** keeps those opcodes in shared memory, so files are compiled once, not on every request. Since PHP 8.0 a **JIT** can turn hot opcodes into machine code, which helps CPU-heavy work such as image processing more than typical web requests, which mostly wait on the database.

> **Difference:** **PHP CLI vs PHP-FPM.** The **CLI** (`php file.php`) runs one script in your terminal and exits; Artisan commands, queue workers and Composer use it. **FPM** is a long-running service that keeps a pool of workers and answers web requests passed by Nginx. They are the same language and engine but separate programs with separate `php.ini` files, so a missing extension or setting may affect one and not the other.

> **In one line:** Install PHP and Composer, run scripts with `php`, and in production let Nginx pass requests to a pool of PHP-FPM workers with OPcache turned on.

## 70.3 Syntax, types, control flow and functions

### Variables, strings and arrays

Every variable name starts with `$`. Statements end with a semicolon. Variables do not need to be declared before use, but reading one that was never set gives a warning, so set everything before you read it.

```php
<?php
declare(strict_types=1);

// Variables start with $. Types belong to values, but we can declare them on functions.
$name = 'Ayesha';
$items = 3;
$price = 1499.50;
$inStock = true;

// Double quotes interpolate variables; single quotes do not.
echo "Hello, $name. You have {$items} items.\n";
echo 'No $interpolation here' . "\n";

// One array type works as a list and as a map.
$cart = ['kurta', 'dupatta', 'sandals'];       // list: keys 0, 1, 2
$prices = ['kurta' => 2500, 'dupatta' => 900];  // map: string keys
$cart[] = 'bangles';                             // append
echo count($cart) . " items, kurta costs {$prices['kurta']}\n";

foreach ($prices as $product => $amount) {
    echo "$product: Rs $amount\n";
}

// Functional helpers. Note the argument order differs between them.
$doubled = array_map(fn (int $p): int => $p * 2, $prices);
$cheap = array_filter($prices, fn (int $p): bool => $p < 1000);
$total = array_sum($prices);
print_r($doubled);
print_r($cheap);
echo "Total: $total\n";

// Spread and destructuring.
[$first, $second] = $cart;
['kurta' => $kurtaPrice] = $prices;
$all = [...$cart, 'shawl'];
echo "$first, $second, $kurtaPrice, " . implode(', ', $all) . "\n";
```

The string operator is `.` (dot), not `+`. `"$name"` and `"{$name}"` both interpolate; use the braces form for array keys and method calls inside strings. For long text, **heredoc** (`<<<TEXT ... TEXT;`) interpolates like double quotes and **nowdoc** (`<<<'TEXT'`) does not.

The PHP **array** is the most important data structure in the language. It is an ordered hash map. A "list" is just an array whose keys are 0, 1, 2 and so on. This one structure replaces JavaScript's arrays, objects-used-as-maps and `Map`, and Python's lists and dicts.

> **Difference:** **PHP arrays vs JavaScript arrays and objects.** A PHP array keeps insertion order and can mix integer and string keys, so it acts as both a list and a dictionary. JavaScript separates `[]` (list) from `{}` or `Map` (dictionary). PHP arrays are also **values**: assigning `$b = $a` copies the array (cheaply, with copy-on-write), so changing `$b` does not change `$a`. In JavaScript, `b = a` shares the same array. Objects in PHP, like in JavaScript, are passed by handle and are not copied.

> **Common mistake:** Filtering a list and then sending it as JSON. `array_filter` keeps the original keys, so filtering `[0 => 'a', 1 => 'b', 2 => 'c']` to remove `'b'` leaves keys 0 and 2. `json_encode` then produces an object `{"0":"a","2":"c"}` instead of a list, and your Flutter or React client breaks. Wrap the result in `array_values(...)` to renumber the keys, or use Laravel collections, whose `->values()` does the same.

### Types

PHP is dynamically typed, but you can declare types on parameters, return values, properties and class constants. With `declare(strict_types=1)` at the top of a file, calls made from that file must pass exactly the right scalar types. Without it, PHP quietly converts `"15"` to `15` and similar.

| Type | Example | Notes |
|---|---|---|
| `int`, `float`, `string`, `bool` | `int $qty` | Scalar types |
| `array` | `array $lines` | Any PHP array; use docblocks such as `list<int>` for detail |
| `?string` | `?string $phone` | Nullable: a string or `null` |
| `int\|float` | `int\|float $amount` | Union type |
| `A&B` | `Countable&Traversable $x` | Intersection: must implement both |
| `mixed` | `mixed $value` | Anything, like TypeScript's `unknown` |
| `void` | `: void` | Returns nothing |
| `never` | `: never` | Never returns: always throws or exits |
| `static`, `self` | `: static` | The current class, for fluent methods |
| `callable`, `iterable`, `object` | `iterable $rows` | Special pseudo-types |

PHP has no generics in the language. Tools such as **PHPStan** and **Psalm** read generic types from docblock comments like `/** @var list<Product> */` and check them before your code runs, in the same way the TypeScript compiler checks types that disappear at run time.

### Control flow and match

`if`, `elseif`, `else`, `while`, `do ... while`, `for` and `foreach` work as in other C-style languages. `switch` exists but uses loose comparison (`==`) and falls through without `break`. Modern code uses **`match`** instead: it is an expression that returns a value, compares strictly (`===`), has no fall-through, and throws `UnhandledMatchError` if no arm matches.

### Functions, named arguments and closures

```php
<?php
declare(strict_types=1);

// Typed parameters, a default value and a return type.
function deliveryFee(float $subtotal, string $city = 'Lahore', bool $express = false): float
{
    $base = match (true) {
        $subtotal >= 5000 => 0.0,          // free delivery
        $city === 'Lahore' => 150.0,
        default => 250.0,
    };

    return $express ? $base + 200 : $base;
}

echo deliveryFee(3000), "\n";                              // 150
echo deliveryFee(3000, express: true), "\n";               // 350, skips $city
echo deliveryFee(subtotal: 6000, city: 'Multan'), "\n";    // 0

// Union and nullable types.
function findDiscount(string $code): int|float|null
{
    return match ($code) {
        'EID10' => 10,
        'HALF' => 0.5,
        default => null,
    };
}
var_dump(findDiscount('EID10'), findDiscount('nope'));

// Variadic parameters collect extra arguments into an array.
function sumAll(int ...$numbers): int
{
    return array_sum($numbers);
}
echo sumAll(1, 2, 3), "\n";

// Closures capture outer variables with `use`; arrow functions capture automatically.
$taxRate = 0.17;
$withTax = function (float $amount) use ($taxRate): float {
    return round($amount * (1 + $taxRate), 2);
};
$withTaxArrow = fn (float $amount): float => round($amount * (1 + $taxRate), 2);
echo $withTax(1000), ' ', $withTaxArrow(1000), "\n";

// First-class callable syntax: strtoupper(...) is a Closure.
$shout = strtoupper(...);
echo $shout('sale'), "\n";

// never: this function always throws or exits.
function fail(string $message): never
{
    throw new RuntimeException($message);
}

// PHP 8.5 pipe operator: pass the left value into the callable on the right.
$slug = '  Summer Lawn Sale  '
    |> trim(...)
    |> strtolower(...)
    |> (fn (string $s): string => str_replace(' ', '-', $s));
echo $slug, "\n";
```

Points to notice:

- **Named arguments** (`express: true`) let you skip optional parameters and make calls self-explaining. They work with every PHP function, including built-ins. The parameter name becomes part of the function's public contract, so renaming it can break callers.
- `match (true)` is a common pattern for a list of conditions: the first arm whose condition is `true` wins.
- A normal `function () use ($x)` closure captures `$x` **by value** at the moment it is created. Write `use (&$x)` to capture by reference. Arrow functions `fn () =>` capture by value automatically but can contain only one expression.
- The **pipe operator** `|>` (PHP 8.5) passes the value on its left as the only argument to the callable on its right. Arrow functions in a pipe must be wrapped in brackets. PHP 8.6 adds **partial function application**, so `str_replace(' ', '-', ?)` can replace the arrow function.

> **Difference:** **`==` vs `===`.** `==` compares after type juggling, so `'1' == 1` is `true` and `null == false` is `true`. `===` compares value and type, so `'1' === 1` is `false`. PHP 8 made `==` safer (`0 == 'abc'` is now `false`), but professional PHP uses `===` everywhere, just as you use `===` in TypeScript. `match` and `in_array($x, $list, true)` use strict comparison.

> **Tip:** Put `declare(strict_types=1);` as the first statement of every PHP file you write. Laravel's own skeleton files do not all include it, so many teams add it with a Pint rule. It turns a class of silent bugs ("why is the quantity `0`?") into an immediate `TypeError`.

> **In one line:** Modern PHP is a C-style language with `$` variables, a single ordered array type, strict optional types, `match` expressions, named arguments and functional pipes.

## 70.4 Classes, interfaces, traits, enums and attributes

PHP's object model is close to Java's and TypeScript's: classes with single inheritance, interfaces, abstract classes, `public`/`protected`/`private` visibility and static members. On top of that it has **traits**, **enums**, **readonly** properties and classes, **property hooks** and **attributes**. The example below models a small part of an online store and uses all of them. Read the comments, then run it with `php oop.php`.

```php
<?php
declare(strict_types=1);

namespace Shop\Domain;

use InvalidArgumentException;

// A backed enum: each case has a string value that can be stored in a database.
enum OrderStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Shipped = 'shipped';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Waiting for payment',
            self::Paid => 'Paid',
            self::Shipped => 'On the way',
            self::Cancelled => 'Cancelled',
        };
    }

    public function canMoveTo(self $next): bool
    {
        return in_array($next, match ($this) {
            self::Pending => [self::Paid, self::Cancelled],
            self::Paid => [self::Shipped, self::Cancelled],
            self::Shipped, self::Cancelled => [],
        }, true);
    }
}

// A readonly value object. Constructor promotion declares and assigns the properties.
final readonly class Money
{
    public function __construct(
        public int $amount,          // in paisa, never a float
        public string $currency = 'PKR',
    ) {
        if ($amount < 0) {
            throw new InvalidArgumentException('Amount cannot be negative');
        }
    }

    public function add(Money $other): Money
    {
        if ($other->currency !== $this->currency) {
            throw new InvalidArgumentException('Currency mismatch');
        }
        return new Money($this->amount + $other->amount, $this->currency);
    }

    // PHP 8.5 "clone with": copy this object and change some properties.
    // Readonly properties can only be changed from inside the class, so do it here.
    public function withAmount(int $amount): static
    {
        return clone($this, ['amount' => $amount]);
    }

    public function format(): string
    {
        return sprintf('%s %s', $this->currency, number_format($this->amount / 100, 2));
    }
}

interface HasTotal
{
    public function total(): Money;
}

// A trait is a bundle of methods copied into a class.
trait HasTimestamps
{
    public ?\DateTimeImmutable $createdAt = null;

    public function touch(): void
    {
        $this->createdAt = new \DateTimeImmutable();
    }
}

final class Order implements HasTotal
{
    use HasTimestamps;

    /** @var list<array{sku: string, price: Money, qty: int}> */
    private array $lines = [];

    // PHP 8.4 asymmetric visibility: anyone can read, only this class can write.
    public private(set) OrderStatus $status = OrderStatus::Pending;

    // PHP 8.4 property hook: a computed, read-only property.
    public int $itemCount {
        get => array_sum(array_column($this->lines, 'qty'));
    }

    public function __construct(public readonly string $customerEmail)
    {
        $this->touch();
    }

    public function addLine(string $sku, Money $price, int $qty = 1): static
    {
        $this->lines[] = ['sku' => $sku, 'price' => $price, 'qty' => $qty];
        return $this; // returning $this allows chaining
    }

    public function moveTo(OrderStatus $next): void
    {
        if (!$this->status->canMoveTo($next)) {
            throw new \DomainException("Cannot go from {$this->status->value} to {$next->value}");
        }
        $this->status = $next;
    }

    public function total(): Money
    {
        $sum = new Money(0);
        foreach ($this->lines as $line) {
            $sum = $sum->add(new Money($line['price']->amount * $line['qty']));
        }
        return $sum;
    }
}

$order = (new Order('sara@example.com'))
    ->addLine('KURTA-RED-M', new Money(250000), 2)
    ->addLine('DUPATTA-01', new Money(90000));

echo $order->itemCount, ' items, ', $order->total()->format(), "\n";
echo $order->status->label(), "\n";
$order->moveTo(OrderStatus::Paid);
echo $order->status->label(), "\n";

var_dump(OrderStatus::from('shipped'));     // enum(Shop\Domain\OrderStatus::Shipped)
var_dump(OrderStatus::tryFrom('lost'));     // NULL instead of an error

try {
    $order->moveTo(OrderStatus::Pending);
} catch (\DomainException $e) {
    echo 'Refused: ', $e->getMessage(), "\n";
}

$price = new Money(100000);
echo $price->withAmount(120000)->format(), ' (was ', $price->format(), ")\n";
```

The output is:

```text
3 items, PKR 5,900.00
Waiting for payment
Paid
enum(Shop\Domain\OrderStatus::Shipped)
NULL
Refused: Cannot go from paid to pending
PKR 1,200.00 (was PKR 1,000.00)
```

What each feature does:

- **Namespaces** (`namespace Shop\Domain;`) group classes like folders, and `use` imports a class by its full name. The backslash `\` separates parts of a name. `\DateTimeImmutable` with a leading backslash means "the global class", not one inside `Shop\Domain`.
- **Constructor promotion** (`public function __construct(public int $amount)`) declares a property and assigns it in one line, exactly like `constructor(public amount: number)` in TypeScript.
- **`readonly`** properties can be set once, inside the class, and never changed. A **`readonly class`** makes every property readonly. This is the PHP way to build immutable **value objects** such as `Money`.
- **Enums** (PHP 8.1) are real types. A **backed enum** (`enum OrderStatus: string`) gives each case a value you can store in a database. `from()` turns a stored value back into a case and throws on bad input; `tryFrom()` returns `null` instead. Enums can have methods and implement interfaces.
- **Interfaces** declare methods a class promises to have. A class can implement many interfaces but extend only one class.
- **Traits** (`trait HasTimestamps`) are bundles of properties and methods that are copied into a class with `use`. Laravel uses traits heavily: `HasFactory`, `Notifiable`, `HasApiTokens` and `SoftDeletes` are all traits.
- **Asymmetric visibility** (PHP 8.4): `public private(set)` means anyone can read the property, but only the class itself can change it. That protects the order status without writing a getter method.
- **Property hooks** (PHP 8.4): `public int $itemCount { get => ...; }` computes a value each time the property is read, like a getter in TypeScript or Dart.
- **`final`** stops other classes from extending a class. Many teams make classes `final` by default and open them only when needed.
- **"Clone with"** (PHP 8.5): `clone($this, ['amount' => $amount])` copies an object and changes some properties, which is the usual way to "modify" an immutable object. The constructor does not run again, so validation in the constructor is skipped.

> **Difference:** **Abstract class vs interface vs trait.** An **interface** is a contract with no code: "every payment gateway has `charge()`". An **abstract class** is a partly built parent class with shared code and some methods left for children to write; a class can extend only one. A **trait** is reusable code with no type of its own: you cannot type-hint a trait, and `instanceof` does not work with it. Use interfaces for types, abstract classes for a real "is a" family, and traits to share small helpers across unrelated classes.

> **Difference:** **Enum vs class constants.** Before PHP 8.1, statuses were written as constants (`const STATUS_PAID = 'paid';`) and passed around as plain strings, so a function that wanted a status accepted any string, including typos. An enum is its own type: a parameter typed `OrderStatus $status` accepts only the four cases, `match` over an enum can cover every case, and PHPStan warns when you miss one. Use enums for any closed set of values.

> **Common mistake:** Storing money as a `float`. `0.1 + 0.2` is not exactly `0.3` in PHP either (Chapter 1 explains why). Store amounts as integers in the smallest unit (paisa or cents), as `Money` does, or use the `bcmath` extension or a library such as `brick/money` for decimal arithmetic. The same rule applies in your NestJS and Prisma code.

### Attributes

**Attributes** (PHP 8.0) attach structured metadata to classes, methods, properties and parameters. They look like `#[Name(arguments)]` and are similar to TypeScript decorators in NestJS, with one big difference: an attribute does nothing by itself. Some code must read it with the **Reflection API** and act on it. This tiny router shows the idea:

```php
<?php
declare(strict_types=1);

// Declare an attribute: a class marked with #[Attribute].
#[Attribute(Attribute::TARGET_METHOD)]
final class Route
{
    public function __construct(
        public string $method,
        public string $path,
    ) {}
}

final class ProductController
{
    #[Route('GET', '/products')]
    public function index(): string
    {
        return 'all products';
    }

    #[Route('POST', '/products')]
    public function store(): string
    {
        return 'created';
    }
}

// A tiny "framework": read the attributes with reflection and build a route table.
$routes = [];
foreach ((new ReflectionClass(ProductController::class))->getMethods() as $method) {
    foreach ($method->getAttributes(Route::class) as $attribute) {
        $route = $attribute->newInstance();
        $routes["{$route->method} {$route->path}"] = [ProductController::class, $method->getName()];
    }
}

foreach ($routes as $key => [$class, $action]) {
    echo str_pad($key, 16), '=> ', (new $class())->$action(), "\n";
}
```

PHP ships some attributes that the engine itself understands: `#[\Override]` (PHP 8.3) makes PHP check that a method really overrides a parent method, `#[\SensitiveParameter]` hides a parameter's value from stack traces, `#[\Deprecated]` (PHP 8.4) marks your own functions as deprecated, and `#[\NoDiscard]` (PHP 8.5) warns when a return value is ignored. Laravel 13 uses attributes for model settings (`#[Fillable]`, `#[Hidden]`), console commands (`#[Signature]`), controller middleware and job options, as you will see in section 70.8.

> **Difference:** **PHP attributes vs NestJS decorators.** A TypeScript decorator is a function that runs when the class is defined and can change the class. A PHP attribute is only data. Nothing happens until a framework calls `getAttributes()` through reflection and decides what to do. That makes attributes easier to reason about, because they cannot have hidden side effects, but it means you must know which framework reads each one.

> **In one line:** Modern PHP objects use constructor promotion, readonly value objects, enums for closed sets, traits for shared helpers, and attributes as metadata that frameworks read.

## 70.5 Errors, null safety and memory

### Exceptions and errors

PHP has two families of things you can throw and catch. Both implement the **`Throwable`** interface:

- **`Exception`** and its children are for problems your application expects and may handle: a product is out of stock, a payment failed, a file is missing.
- **`Error`** and its children are for problems in the code or engine: calling a missing function, a `TypeError` from a wrong argument type, `DivisionByZeroError`. You rarely catch these, except at the top level to log them.

```php
<?php
declare(strict_types=1);

final class OutOfStock extends RuntimeException
{
    public function __construct(public readonly string $sku, int $wanted, int $left)
    {
        parent::__construct("Only $left of $sku left, $wanted requested");
    }
}

function reserve(array &$stock, string $sku, int $qty): void
{
    $left = $stock[$sku] ?? 0;           // ?? gives a default when the key is missing or null
    if ($qty > $left) {
        throw new OutOfStock($sku, $qty, $left);
    }
    $stock[$sku] = $left - $qty;
}

$stock = ['KURTA-RED-M' => 2];

try {
    reserve($stock, 'KURTA-RED-M', 1);
    reserve($stock, 'KURTA-RED-M', 5);
} catch (OutOfStock $e) {
    echo "Sorry: {$e->getMessage()} (sku {$e->sku})\n";
} finally {
    echo "Stock now: {$stock['KURTA-RED-M']}\n";
}

// Error (engine problems) and Exception (app problems) both implement Throwable.
try {
    strlen();                             // wrong number of arguments
} catch (ArgumentCountError $e) {
    echo get_class($e), ' is an Error: ', var_export($e instanceof Error, true), "\n";
}

try {
    echo intdiv(10, 0);
} catch (DivisionByZeroError $e) {
    echo "Caught: {$e->getMessage()}\n";
}

// With strict_types=1 a wrong scalar type is a TypeError, not a silent conversion.
function cents(int $amount): int { return $amount * 100; }
try {
    echo cents('15');
} catch (TypeError $e) {
    echo "TypeError caught\n";
}

// Null safety helpers.
$user = null;
echo $user?->address?->city ?? 'No city', "\n";  // ?-> stops at null
$settings = [];
$settings['currency'] ??= 'PKR';                 // assign only if missing or null
echo $settings['currency'], "\n";
```

Older PHP functions often report failure by returning `false` and raising a **warning** (a message, not an exception), and execution continues. `file_get_contents` on a missing file returns `false`; `json_decode` on bad JSON returns `null`. Always check these return values, or use the options that make them throw: `json_decode($text, flags: JSON_THROW_ON_ERROR)`. Laravel turns PHP warnings and notices into `ErrorException`s, so in a Laravel app they stop the request instead of passing silently.

> **Common mistake:** Catching `Exception` everywhere and returning a vague message. `catch (\Exception $e) { return 'Something went wrong'; }` hides the real error, does not catch `Error`, and leaves no log. Catch only the specific exceptions you can handle, such as `OutOfStockException`, and let everything else reach the framework's global handler, which logs it with a stack trace and returns a clean 500 response. Laravel's handler lives in `bootstrap/app.php` under `withExceptions`.

### Null safety

PHP has no compile-time null checking like Dart's sound null safety or TypeScript's `strictNullChecks`. Your tools are nullable types (`?User`), the operators below, and PHPStan, which reports possible `null` access before the code runs.

| Operator | Meaning | TypeScript equivalent |
|---|---|---|
| `$a ?? $b` | `$a` unless it is `null` or not set, else `$b` | `a ?? b` |
| `$a ??= $b` | Set `$a` to `$b` only if `$a` is `null` or not set | `a ??= b` |
| `$user?->address?->city` | Stop and return `null` at the first `null` | `user?.address?.city` |
| `?:` | `$a` if truthy, else `$b` | `a \|\| b` |

> **Difference:** **`isset` vs `empty` vs `is_null`.** `isset($x)` is `true` when `$x` exists and is not `null`, and it never warns about a missing variable or key. `empty($x)` is `true` for anything "falsy": `null`, `0`, `'0'`, `''`, `[]` and `false`. `is_null($x)` checks for `null` only and warns if `$x` was never set. The trap is `empty`: a quantity of `0` or a postcode of `'0'` counts as empty. Prefer explicit checks such as `$qty === 0` or `$name === ''`.

### Memory model

Each PHP request runs in its own memory. When the request ends, PHP frees everything that request created. This is why a slow memory leak in a PHP-FPM app rarely hurts: the memory comes back after each request. Inside a request, PHP uses **reference counting**: each value knows how many variables point to it and is freed when that count drops to zero. A **cycle collector** runs from time to time to free objects that point at each other.

Arrays and strings use **copy-on-write**. `$b = $a` does not copy a large array at once; both names share it until one of them is changed. Objects are passed by **handle**: passing a `User` to a function lets the function change that same user. To pass an array by reference, write `&` in the parameter, as `reserve(array &$stock, ...)` does above.

Long-running PHP processes behave differently. A queue worker or an Octane server keeps one process alive for thousands of jobs or requests. In those, memory leaks and static variables that grow do matter, so workers are restarted regularly (`queue:work --max-jobs=1000` or `--memory=256`).

> **In one line:** Throw specific exceptions for business problems, let the framework handle the rest, guard against `null` with `?->` and `??`, and remember that each request starts with clean memory.

## 70.6 Concurrency: shared-nothing requests, Fibers and queues

### The shared-nothing model

Node.js runs one process with an event loop and handles many requests at once by never blocking. PHP's classic model is the opposite. Each request gets its own worker process from the FPM pool, runs from top to bottom, and may block freely on the database or an HTTP call. Nothing is shared between requests except what lives outside PHP: the database, Redis, files. This is called **shared-nothing**.

```text
  Node.js (one process, event loop)        PHP-FPM (pool of processes)
  ──────────────────────────────────       ───────────────────────────
  req A ─┐                                 req A ──► worker 1 (blocks on DB)
  req B ─┼─► single thread, callbacks      req B ──► worker 2 (blocks on API)
  req C ─┘   and awaits interleave         req C ──► worker 3
                                           req D ──► waits for a free worker
  Must never block the loop.               Concurrency = number of workers.
```

Shared-nothing has real strengths. One bad request cannot corrupt another's state. A memory leak disappears at the end of each request. Scaling out is simple: add more servers behind a load balancer, because none of them keep local state. The cost is that each worker uses its own memory (often 30 to 80 MB for a Laravel app), so a server holds tens or a few hundred workers, not tens of thousands of open connections. PHP-FPM is therefore a poor fit for thousands of long-lived WebSocket connections, which is why Laravel uses a separate server, **Reverb**, for those.

> **Real-world example:** **NOX** streams GPS points from many phones over Socket.IO to a NestJS server. If you rebuilt NOX's admin dashboard in Laravel, you would keep the HTTP pages and REST endpoints on PHP-FPM, and run the live location stream through **Laravel Reverb**, Laravel's own WebSocket server, which is a separate long-running process built on an event loop. Laravel's broadcasting system sends events from normal PHP code to Reverb, and the browser listens with the Laravel Echo library. Each part uses the model it is good at.

### Fibers

**Fibers** (PHP 8.1) are functions that can pause themselves and be resumed later, keeping their own stack. They are the low-level building block for asynchronous libraries.

```php
<?php
declare(strict_types=1);

// A Fiber is a function that can pause itself and be resumed later.
$fiber = new Fiber(function (string $orderId): string {
    echo "Checking payment for $orderId\n";
    $status = Fiber::suspend('waiting-for-bank');   // pause, hand a value out
    echo "Bank answered: $status\n";
    return "order $orderId is $status";
});

$handedOut = $fiber->start('A-1001');   // runs until the first suspend
echo "Fiber paused with: $handedOut\n";
$fiber->resume('paid');                   // continue from the suspend point
echo $fiber->getReturn(), "\n";
```

You will almost never write `new Fiber` in application code. Libraries such as **ReactPHP** and **AMPHP** use Fibers to run an event loop in PHP, so code can wait on many sockets at once while still looking like normal top-to-bottom code. PHP 8.6 added a native **polling API** (`Io\Poll`) that uses epoll or kqueue, which gives these libraries a fast, standard way to watch many connections.

### How Laravel apps do work in parallel

In everyday Laravel work, you get concurrency in four ways:

1. **More workers.** FPM runs many requests in parallel. You tune `pm.max_children` to fit memory.
2. **Queues.** Slow work (emails, image resizing, calling a payment gateway's webhook) goes into a queue as a **job**, and separate worker processes run the jobs. Section 70.8 covers this in detail.
3. **Parallel HTTP calls.** `Http::pool()` sends several outgoing HTTP requests at the same time through Guzzle and waits for all of them.
4. **The `Concurrency` facade.** `Concurrency::run([fn () => ..., fn () => ...])` runs closures in separate PHP processes and returns all results.

```php
<?php

use App\Models\Order;
use App\Models\Product;
use Illuminate\Support\Facades\Concurrency;
use Illuminate\Support\Facades\Http;

// Three slow dashboard queries in parallel child processes.
[$orders, $revenue, $lowStock] = Concurrency::run([
    fn () => Order::whereDate('created_at', today())->count(),
    fn () => Order::whereDate('created_at', today())->sum('total'),
    fn () => Product::where('stock', '<', 5)->count(),
]);

// Ask two courier companies for a quote at the same time.
$responses = Http::pool(fn ($pool) => [
    $pool->as('tcs')->timeout(5)->get('https://api.example-courier.pk/quote', ['city' => 'Lahore']),
    $pool->as('leopards')->timeout(5)->get('https://api.other-courier.pk/rates', ['to' => 'LHE']),
]);
$cheapest = min($responses['tcs']->json('price'), $responses['leopards']->json('amount'));
```

### Octane and FrankenPHP: keeping the app in memory

A classic PHP request boots the whole framework, loads configuration and registers services, then throws it all away. **Laravel Octane** keeps the booted application in memory and reuses it for many requests, using one of three app servers: **FrankenPHP**, **Swoole** or **RoadRunner**. This removes the boot cost and can give a large increase in requests per second.

**FrankenPHP** is an app server written in Go on top of the Caddy web server. It serves HTTPS directly, has a "worker mode" that keeps the app in memory, and since 2025 is supported by The PHP Foundation and lives in the official PHP organisation on GitHub.

```bash
composer require laravel/octane
php artisan octane:install --server=frankenphp
php artisan octane:start --workers=4 --max-requests=500
```

> **Warning:** Under Octane, the app is no longer wiped between requests. A value you put in a static property, or a singleton that remembers the current user, leaks into the next user's request. Never store request data in static properties or singletons, and inject the `Request` where you need it. Test the app under Octane before you switch production to it.

> **Looking ahead:** PHP is slowly gaining the pieces for long-running and asynchronous servers: Fibers in 8.1, a native polling API in 8.6, FrankenPHP's worker mode under The PHP Foundation, and Octane in Laravel. Expect more Laravel and Symfony apps to run as long-lived workers by default in the next few years, and expect async libraries to build on the standard polling API. Learn now to write code with no hidden global state, because that is what keeps an app correct when it moves from "fresh process per request" to "one process for many requests".

> **In one line:** Classic PHP gets concurrency from many isolated worker processes and queues, while Fibers, Octane and FrankenPHP add in-memory and asynchronous options when you need them.

## 70.7 Composer, PSR standards, project structure and testing

### Composer

> **The problem it solved:** Before 2012, sharing PHP code meant downloading zip files and copying them into your project, or using **PEAR**, an older package system that installed packages globally for the whole server, so two projects could not use different versions of the same library. Every framework also had its own way of loading class files. In 2012 **Nils Adermann** and **Jordi Boggiano** released **Composer**, a per-project dependency manager inspired by npm and Bundler, together with **Packagist**, the public package registry. Composer resolves version constraints, writes a lock file and generates an **autoloader**, so you never write `require 'some/file.php'` again. Within a few years almost every PHP project, including Laravel and Symfony, was built on it.

> **From the past:** In January 2019 the PHP team took the **PEAR** website offline after finding that the file `go-pear.phar`, the installer people downloaded to set up PEAR, had been replaced with a version containing a backdoor. The team said the bad file may have been on the server for about six months. Anyone who installed PEAR from the website in that time had to check their machines. The lesson for every package manager: check what you install, prefer signed or hashed downloads, and pin versions in a lock file, which is exactly what `composer.lock` does.

Composer has three commands you use every day:

```bash
composer require guzzlehttp/guzzle         # add a dependency, update composer.json and composer.lock
composer require --dev phpstan/phpstan     # a dependency only needed for development
composer install                           # install exactly the versions in composer.lock
composer update laravel/framework          # move one package to the newest allowed version
composer dump-autoload                     # rebuild the autoloader after adding classes by hand
composer audit                             # check installed packages against known advisories
composer outdated --direct                 # list your direct dependencies that have newer versions
```

### composer.json, field by field

This is a trimmed version of the `composer.json` that a new Laravel 13 project contains, with the Pest test framework and Sanctum added:

```json
{
    "name": "willaye/online-store",
    "type": "project",
    "require": {
        "php": "^8.3",
        "laravel/framework": "^13.0",
        "laravel/sanctum": "^4.0",
        "laravel/tinker": "^3.0"
    },
    "require-dev": {
        "fakerphp/faker": "^1.23",
        "laravel/pint": "^1.27",
        "pestphp/pest": "^4.0",
        "pestphp/pest-plugin-laravel": "^4.0"
    },
    "autoload": {
        "psr-4": {
            "App\\": "app/",
            "Database\\Factories\\": "database/factories/",
            "Database\\Seeders\\": "database/seeders/"
        }
    },
    "autoload-dev": {
        "psr-4": { "Tests\\": "tests/" }
    },
    "scripts": {
        "dev": ["Composer\\Config::disableProcessTimeout", "@php artisan dev"],
        "test": ["@php artisan config:clear --ansi", "@php artisan test"]
    },
    "config": {
        "optimize-autoloader": true,
        "sort-packages": true,
        "allow-plugins": { "pestphp/pest-plugin": true }
    },
    "minimum-stability": "stable",
    "prefer-stable": true
}
```

- `require` lists what the app needs in production, including the PHP version itself. `^13.0` means "13.0 or newer, but below 14.0", the same caret rule as npm.
- `require-dev` lists tools needed only on developer machines and in CI. Deploy with `composer install --no-dev` to leave them out.
- `autoload.psr-4` maps a namespace prefix to a folder. `App\Models\Product` is loaded from `app/Models/Product.php`.
- `scripts` are like npm scripts. `composer run dev` starts the Laravel server, queue worker, log viewer and Vite together; `composer test` runs the tests.
- `config.allow-plugins` lists the Composer plugins allowed to run code during install, a safety check added in Composer 2.2.
- `composer.lock` records the exact version and checksum of every installed package. Commit it for applications, so every machine and the server install identical code.

> **Difference:** **Composer vs npm.** Both install per-project dependencies, use semantic version ranges and write a lock file. Composer installs into `vendor/` and gives each package exactly one version for the whole project: if two packages need incompatible versions of a third, Composer refuses to install instead of nesting copies, as npm can. Composer also generates the autoloader that loads classes on demand. There is no equivalent of `npx`; tools installed with Composer live in `vendor/bin/`.

> **From the past:** On 28 March 2021 two commits were pushed to the official **php-src** repository on the PHP project's own Git server. They were made to look as if they came from **Rasmus Lerdorf** and **Nikita Popov**, two well-known core developers. The commits added a backdoor: a request with a specially crafted `User-Agentt` header (note the double "t") starting with the word "zerodium" would run any PHP code the attacker sent. Other developers noticed the commits within hours and reverted them before they reached any release. The PHP team then stopped using its own Git server and moved the main repository to GitHub. The lesson: code review and visible history catch attacks that pass authentication, and even a language's own source is part of your supply chain.

### PSR standards

The **PHP Framework Interop Group** (PHP-FIG), formed in 2009, publishes **PSRs** (PHP Standard Recommendations) so that libraries from different frameworks can work together. You will meet these most often:

| PSR | Topic | Why you care |
|---|---|---|
| PSR-1, PSR-12, PER-CS | Coding style | Class names in `StudlyCase`, methods in `camelCase`, four-space indent. Pint and PHP-CS-Fixer apply them |
| PSR-4 | Autoloading | Namespace maps to folder; how Composer finds classes |
| PSR-3 | Logger interface | Any library can log through Laravel's logger (Monolog) |
| PSR-7, PSR-17 | HTTP message objects and factories | Shared request and response objects across libraries |
| PSR-11 | Container interface | `get()` and `has()` on dependency injection containers |
| PSR-15 | HTTP middleware | Middleware that works in Slim, Mezzio and others |
| PSR-18 | HTTP client | Swap Guzzle or Symfony HttpClient behind one interface |

Laravel follows PSR-4, PSR-3 and PSR-11, and its HTTP layer is built on Symfony's HttpFoundation rather than PSR-7.

### Project structure of a plain PHP library

```text
money-lib/
├── composer.json        # name, dependencies, PSR-4 autoload
├── composer.lock        # exact versions (commit for apps; optional for libs)
├── src/                 # namespace Willaye\Money\  →  src/
│   └── Money.php
├── tests/
│   └── MoneyTest.php
├── phpunit.xml          # test configuration
├── phpstan.neon         # static analysis configuration
└── vendor/              # installed packages, never committed
```

### Testing with PHPUnit and Pest

**PHPUnit**, created by **Sebastian Bergmann**, has been PHP's standard test framework for about twenty years. Tests are classes whose methods start with `test` or carry the `#[Test]` attribute. **Pest**, created by **Nuno Maduro** and first released in 2020, runs on top of PHPUnit but lets you write tests as functions with an `expect()` API, much like Jest or Vitest. The `laravel new` installer asks which one you want and suggests Pest.

```php
<?php
// tests/Unit/MoneyTest.php (PHPUnit style)

namespace Tests\Unit;

use InvalidArgumentException;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use Shop\Domain\Money;

final class MoneyTest extends TestCase
{
    #[Test]
    public function it_adds_two_amounts(): void
    {
        $sum = (new Money(1000))->add(new Money(250));

        $this->assertSame(1250, $sum->amount);
    }

    #[Test]
    public function it_rejects_negative_amounts(): void
    {
        $this->expectException(InvalidArgumentException::class);
        new Money(-1);
    }
}
```

The same tests in Pest:

```php
<?php
// tests/Unit/MoneyTest.php (Pest style)

use Shop\Domain\Money;

test('it adds two amounts', function () {
    expect((new Money(1000))->add(new Money(250))->amount)->toBe(1250);
});

test('it rejects negative amounts', function () {
    new Money(-1);
})->throws(InvalidArgumentException::class);

// A dataset runs the same test once per row.
test('formats amounts in rupees', function (int $paisa, string $text) {
    expect((new Money($paisa))->format())->toBe($text);
})->with([
    [0, 'PKR 0.00'],
    [149900, 'PKR 1,499.00'],
]);
```

```bash
./vendor/bin/pest                 # run all tests
./vendor/bin/pest --filter=money  # run tests whose name matches
php artisan test --parallel       # Laravel: run tests in several processes
```

### Static analysis and formatting

**PHPStan** reads your code without running it and reports type errors, calls to missing methods and possible `null` access. It has levels from 0 (loose) to 10 (strictest). **Larastan** is a PHPStan extension that understands Laravel's magic, such as Eloquent properties and facades. **Pint** is Laravel's code formatter, built on PHP-CS-Fixer, and plays the role Prettier plays in your TypeScript projects.

```bash
composer require --dev larastan/larastan
./vendor/bin/phpstan analyse app --level=6    # find type problems
./vendor/bin/pint                              # format every file
./vendor/bin/pint --test                       # CI: fail if anything is not formatted
```

> **Tip:** Run Pint, PHPStan and the tests in your GitHub Actions workflow (Chapter 34) on every pull request. A typical PHP pipeline is: `composer install`, `pint --test`, `phpstan analyse`, `php artisan test`. Together they give you most of the safety a TypeScript compiler gives you, before code reaches production.

> **In one line:** Composer installs packages and autoloads classes by PSR-4, PSRs let libraries work together, and Pest or PHPUnit plus PHPStan and Pint keep PHP code correct and tidy.

## 70.8 Laravel in depth

> **The problem it solved:** By 2010 PHP had several frameworks, and **CodeIgniter** was one of the most popular because it was small and easy. It did not include authentication or authorisation, so every project wrote its own login code. **Taylor Otwell**, a .NET developer at the time, released the first beta of **Laravel** in June 2011 to fill that gap and to bring the clean, convention-based style he admired in Ruby on Rails to PHP. Laravel 4 in 2013 was rebuilt from Composer packages, and over the following years the team added a queue system, a scheduler, real-time broadcasting and first-party products for hosting and deployment. The goal never changed: one framework that answers most of the questions a web product raises, so the developer spends time on the product.

All the code in this section comes from one small online store project, the same one section 70.10 completes. Every file was run with Laravel 13 and its tests pass.

### Creating a project

```bash
laravel new online-store      # asks about a starter kit, the test framework (choose Pest) and the database
cd online-store
php artisan install:api       # adds routes/api.php and Laravel Sanctum for token authentication
composer run dev              # starts the web server, a queue worker, the log viewer and Vite together
```

A new project has this layout. Each folder has one job, and Laravel finds things by these conventions:

```text
online-store/
├── app/
│   ├── Http/Controllers/   # classes that handle requests
│   ├── Models/             # Eloquent models, one per table
│   └── Providers/          # AppServiceProvider: bindings and boot code
├── bootstrap/app.php       # routing, middleware and exception setup
├── config/                 # one PHP file per area: database, queue, mail...
├── database/
│   ├── migrations/         # schema changes, in time order
│   ├── factories/          # fake data for tests
│   └── seeders/            # starting data
├── public/index.php        # the single entry point for every web request
├── resources/views/        # Blade templates
├── routes/                 # web.php, api.php, console.php
├── storage/                # logs, cache, uploaded files
├── tests/                  # Pest or PHPUnit tests
├── .env                    # secrets and settings for this machine only
└── artisan                 # the command-line tool
```

The `.env` file holds database passwords, API keys and the `APP_KEY` that encrypts cookies and sessions. It is listed in `.gitignore` and must never be committed. Code reads settings through `config('services.payments.webhook_secret')`, and the files in `config/` read `.env` with `env()`.

### The request lifecycle

Every web request takes the same path through the framework. Going back to the hotel, the guest passes the door staff, reaches the front desk and is sent to one department.

```text
 public/index.php      every request starts here (Nginx sends it)
       │
       ▼
 bootstrap/app.php     builds the Application (the service container)
       │
       ▼
 HTTP kernel           global middleware: trim strings, maintenance mode...
       │
       ▼
 Router                matches method + URL to a route
       │
       ▼
 Route middleware      auth:sanctum, throttle, your own checks
       │
       ▼
 Controller action     form request validates, models load, work happens
       │
       ▼
 Response              JSON, a Blade view or a redirect, back the same way
```

### Routing

Routes connect an HTTP method and URL to code. Web routes in `routes/web.php` get sessions, cookies and CSRF protection. API routes in `routes/api.php` are stateless and get the `/api` prefix automatically.

```php
<?php
// routes/api.php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentWebhookController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Middleware\VerifyPaymentSignature;
use Illuminate\Support\Facades\Route;

// Everything here is prefixed with /api automatically.
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{product:slug}', [ProductController::class, 'show']);

Route::post('/webhooks/payments', PaymentWebhookController::class)
    ->middleware(VerifyPaymentSignature::class);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/products', [ProductController::class, 'store']);

    Route::get('/cart', [CartController::class, 'index']);
    Route::put('/cart/{product}', [CartController::class, 'update']);
    Route::delete('/cart/{product}', [CartController::class, 'destroy']);
    Route::post('/checkout', CheckoutController::class);

    Route::apiResource('orders', OrderController::class)->only(['index', 'store', 'show']);
});
```

- `[ProductController::class, 'index']` names a controller method. A class with a single `__invoke` method, such as `CheckoutController`, can be passed alone.
- `{product:slug}` is **route model binding**. Laravel loads the `Product` whose `slug` column matches the URL and passes it to the controller, or returns 404 if there is none. `{product}` alone binds by `id`.
- `throttle:5,1` allows five login attempts per minute per client, which slows down password guessing.
- `Route::apiResource` creates the five standard REST routes (index, store, show, update, destroy). `->only()` keeps the ones you need.

Run `php artisan route:list --path=api` to print every route with its method, URL and controller action. It is the quickest way to check what a group of routes really produced.

### Controllers and the service container

A controller groups the actions for one resource. Laravel creates controllers through its **service container**, the same idea as the NestJS injector in Chapter 23: when a constructor or method asks for a class, the container builds it, with its own dependencies, and passes it in. You do not register most classes. The container reads the type hints with reflection and builds concrete classes automatically.

```php
<?php
// app/Http/Controllers/Api/ProductController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    // GET /api/products?search=lawn
    public function index(Request $request): AnonymousResourceCollection
    {
        $products = Product::query()
            ->active()
            ->when($request->string('search')->toString(), function ($query, string $search) {
                $query->where('name', 'like', "%{$search}%");   // bound safely, not concatenated
            })
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return ProductResource::collection($products);
    }

    // GET /api/products/{product:slug}
    public function show(Product $product): ProductResource
    {
        abort_unless($product->is_active, 404);

        return new ProductResource($product);
    }

    // POST /api/products (needs a token with the products:write ability)
    public function store(StoreProductRequest $request): ProductResource
    {
        $product = Product::create($request->validated());

        return new ProductResource($product);
    }
}
```

`->when($value, fn)` adds the `where` only when there is a search term. The `%{$search}%` string is passed to the database as a bound parameter, so it cannot inject SQL (Chapter 25). To swap an interface for a class, such as a `PaymentGateway` interface bound to a JazzCash or Stripe client, add one line in `AppServiceProvider::register()`: `$this->app->bind(PaymentGateway::class, StripeGateway::class);`.

**Facades** such as `Route::`, `DB::`, `Cache::` and `Mail::` look like static calls, but each one forwards the call to an object in the container. They are short to write and still easy to fake in tests (`Mail::fake()`, `Queue::fake()`).

> **Difference:** **Laravel's container vs NestJS modules.** NestJS asks you to list every provider in a module's `providers` array, and an injection fails at startup if you forget. Laravel builds any concrete class on demand by reading its constructor types, so most classes need no registration at all. You only write bindings for interfaces, for singletons and for classes that need configuration. The Laravel way is less typing. The NestJS way finds missing wiring earlier and makes module boundaries explicit.

### Eloquent models and relationships

**Eloquent** is Laravel's ORM. It uses the **Active Record** pattern: each model class maps to one table, each object is one row, and the object saves itself (`$product->save()`). Prisma (Chapter 31) uses the **data mapper** style instead, where a separate client reads and writes plain objects.

```php
<?php
// app/Models/Order.php

namespace App\Models;

use App\Enums\OrderStatus;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'status', 'total', 'shipping_address'])]
class Order extends Model
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,   // the column holds 'paid'; PHP sees OrderStatus::Paid
            'total' => 'integer',
            'paid_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
```

The `Product` model is built the same way, with casts for `price`, `stock` and `is_active`, a `hasMany(OrderItem::class)` relationship, and a **local scope** method `scopeActive(Builder $query)` that adds `where('is_active', true)`, so code can write `Product::active()`.

Laravel guesses names by convention: the `Product` model uses the `products` table, `id` is the primary key, and `belongsTo(User::class)` uses the `user_id` column. **Casts** convert column values when they are read and written: `OrderStatus::class` turns the stored string into the enum from section 70.4, and `'datetime'` gives a Carbon date object.

`#[Fillable([...])]` is the list of columns that `create()` and `update()` may set from an array. This is **mass-assignment protection**, the lesson of `register_globals` from section 70.1. Without it, `Product::create($request->all())` would let a customer send `"price": 1` or `"is_admin": true`.

| Relationship | Example | Method on the model |
|---|---|---|
| One to one | A user has one profile | `hasOne(Profile::class)` / `belongsTo(User::class)` |
| One to many | An order has many items | `hasMany(OrderItem::class)` / `belongsTo(Order::class)` |
| Many to many | Products in many categories | `belongsToMany(Category::class)` with a pivot table |
| Has many through | A seller's order items, through products | `hasManyThrough(OrderItem::class, Product::class)` |
| Polymorphic | Reviews on products and on sellers | `morphMany(Review::class, 'reviewable')` |

Common queries read like sentences:

```php
<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;

$user = User::where('email', 'sara@example.com')->firstOrFail();   // 404 in a controller if missing
$cheap = Product::active()->where('price', '<', 200000)->orderBy('price')->get();
$paidToday = Order::where('status', OrderStatus::Paid)->whereDate('paid_at', today())->sum('total');

// Through a relationship: the query adds "where user_id = ?" for you.
$recent = $user->orders()->latest()->take(5)->get();

// Eager loading: 2 queries in total instead of 1 + one per order.
$orders = Order::with('items.product')->latest()->paginate(10);

// Collections: every get() returns a Collection with map, filter, sum, groupBy...
$byStatus = Order::all()->groupBy(fn (Order $o) => $o->status->value)->map->count();

// Update or create in one call.
$user->cartItems()->updateOrCreate(['product_id' => 7], ['quantity' => 2]);
```

> **Common mistake:** The **N+1 query** problem. `foreach (Order::all() as $order) { echo $order->user->name; }` runs one query for the orders and then one more query for each order's user, so 500 orders mean 501 queries. Load the relationship up front with `Order::with('user')->get()`. Add `Model::preventLazyLoading(! app()->isProduction());` to `AppServiceProvider::boot()` and Laravel throws an exception in development whenever a relationship is loaded lazily, so you find these loops before your users do.

### Migrations, factories and seeders

A **migration** is a PHP class that changes the database schema. Migrations run in file-name order and Laravel records which ones have run in a `migrations` table, so every developer and every server reaches the same schema.

```php
<?php
// database/migrations/2026_12_01_193711_create_products_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();                                  // bigint auto-increment primary key
            $table->string('name');
            $table->string('slug')->unique();              // used in URLs, must not repeat
            $table->text('description')->nullable();
            $table->unsignedInteger('price');              // in paisa: Rs 1,499.00 = 149900
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();                          // created_at and updated_at
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
```

The `orders` and `order_items` migrations follow the same pattern and add foreign keys with explicit delete rules (Chapter 27): `$table->foreignId('user_id')->constrained()->cascadeOnDelete()` on orders, and `restrictOnDelete()` on `order_items.product_id`, so a product that appears in an old order cannot be deleted. `order_items` also stores `unit_price`, the price at the time of the order.

A **factory** describes how to make a fake row, using the Faker library for names and numbers, and a **seeder** fills the database with starting data. With a `ProductFactory` in place, `Product::factory()->count(50)->create()` makes fifty products, and a factory **state** such as `Product::factory()->outOfStock()->create()` overrides some fields. Tests in this chapter use factories for every row they need.

```bash
php artisan make:model Product -mfs   # model + migration + factory + seeder in one command
php artisan migrate                   # run new migrations
php artisan migrate:rollback          # undo the last batch (runs down())
php artisan migrate:fresh --seed      # drop everything, migrate, seed (development only!)
php artisan db:seed                   # run DatabaseSeeder
```

> **Warning:** Never edit a migration that has already run on a shared database or in production. Laravel will not run it again, so your change silently never happens there. Write a new migration that alters the table instead. And never run `migrate:fresh` against production: it drops every table.

### Form requests and validation

Validation rules can sit in the controller (`$request->validate([...])`), but for anything larger Laravel uses a **form request**: a class that authorises and validates the request before the controller method even starts. If validation fails, an API request gets a 422 response with an `errors` object, and a web form is redirected back with the errors and old input.

```php
<?php
// app/Http/Requests/StoreOrderRequest.php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;   // any logged-in customer may place an order
    }

    public function rules(): array
    {
        return [
            'shipping_address' => ['required', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.*.product_id.exists' => 'One of the products no longer exists.',
        ];
    }
}
```

`items.*.quantity` applies a rule to every element of the `items` array. `exists:products,id` checks the database. In the controller, `$request->validated()` returns **only** the fields that have rules, which is a second guard against mass assignment. A bad request produces this response:

```json
{
    "message": "The shipping address field is required. (and 2 more errors)",
    "errors": {
        "shipping_address": ["The shipping address field is required."],
        "items.0.product_id": ["One of the products no longer exists."],
        "items.0.quantity": ["The items.0.quantity field must be at least 1."]
    }
}
```

> **From the past:** In late January 2017 the security firm **Sucuri** reported a flaw in the REST API that had just been added to **WordPress** 4.7. The code that checked whether a request was allowed to edit a post and the code that performed the edit read the post id in different ways. A request with an id such as `123abc` passed the permission check, and was then converted to the number 123, so anyone could change the content of post 123 without logging in. WordPress fixed it quietly in version 4.7.2 and announced it a week later, but within days attackers had defaced well over a million pages on sites that had not updated. The lesson for Laravel code: validate and convert each input once, at the edge, with rules like `integer`, and then use only the validated value everywhere.

### API resources

An **API resource** decides exactly what JSON a model becomes. It keeps database column names, hidden fields and internal numbers out of the public API, in the same way a NestJS response DTO does.

```php
<?php
// app/Http/Resources/ProductResource.php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $this->price,                       // paisa, an integer
            'price_formatted' => 'Rs '.number_format($this->price / 100, 2),
            'in_stock' => $this->stock > 0,                // hide the exact stock number
        ];
    }
}
```

```php
<?php
// app/Http/Resources/OrderResource.php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'total' => $this->total,
            'shipping_address' => $this->shipping_address,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'product' => new ProductResource($item->product),
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
            ])),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
```

The JSON is wrapped in a `data` key. A paginated collection also gets `links` and `meta` keys with page numbers, which a Flutter or React client can use for infinite scrolling. `whenLoaded('items', ...)` includes the items only if the controller eager-loaded them, so the resource never causes an N+1 query by itself.

### Blade templates

**Blade** is Laravel's template language for server-rendered HTML. Files end in `.blade.php` and are compiled to plain PHP and cached. `{{ $value }}` prints a value and escapes HTML, so a product named with a `script` tag shows as text instead of running. `{!! $value !!}` prints raw HTML and should be used only for HTML you created yourself.

A layout is a **Blade component** in `resources/views/components/layout.blade.php`:

```html
@props(['title' => 'Online Store'])
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $title }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body>
    <header><a href="{{ route('products.index') }}">Online Store</a></header>
    <main>{{ $slot }}</main>
</body>
</html>
```

A page uses it as an `x-layout` tag, and whatever is inside the tag becomes `$slot`:

```html
<x-layout title="All products">
    <h1>Products</h1>

    @if ($products->isEmpty())
        <p>Nothing here yet.</p>
    @endif

    <div class="grid">
        @foreach ($products as $product)
            <article>
                {{-- {{ }} escapes HTML, so a product name cannot inject a script --}}
                <h2>{{ $product->name }}</h2>
                <p>Rs {{ number_format($product->price / 100) }}</p>

                @if ($product->stock > 0)
                    <form method="POST" action="{{ route('cart.add', $product) }}">
                        @csrf {{-- hidden token that blocks cross-site form posts --}}
                        <button type="submit">Add to cart</button>
                    </form>
                @else
                    <span class="muted">Out of stock</span>
                @endif
            </article>
        @endforeach
    </div>

    {{ $products->links() }} {{-- pagination links --}}
</x-layout>
```

The route that renders it lives in `routes/web.php`:

```php
<?php
// routes/web.php

use App\Models\Product;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('products.index', [
        'products' => Product::active()->orderBy('name')->paginate(12),
    ]);
})->name('products.index');

Route::post('/cart/{product}', function (Product $product) {
    session()->push('cart', $product->id);   // store the id in the user's session
    return back()->with('status', "{$product->name} added to cart");
})->name('cart.add');
```

`@csrf` adds a hidden field with a token tied to the user's session. Every POST, PUT and DELETE to a web route without the right token is rejected with a 419 error, which blocks cross-site request forgery (Chapter 25). API routes using tokens do not need it.

### Sanctum authentication and policies

**Laravel Sanctum** provides two kinds of authentication. For a mobile app or a third-party client, it issues **API tokens**. For your own single-page app on the same domain, it uses Laravel's normal session cookies, so no token is ever stored in JavaScript.

```php
<?php
// app/Http/Controllers/Api/AuthController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // POST /api/login  { "email": "...", "password": "...", "device_name": "pixel-8" }
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['required', 'string', 'max:100'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        // The plain token is shown once. Only its SHA-256 hash is stored.
        $token = $user->createToken($data['device_name'], ['orders:create']);

        return response()->json(['token' => $token->plainTextToken]);
    }

    // POST /api/logout: delete only the token used for this request.
    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();   // 204
    }
}
```

The `User` model uses the `HasApiTokens` trait and casts `password` to `'hashed'`, so assigning a plain password stores a bcrypt hash automatically. A Flutter app sends the token as `Authorization: Bearer 3|abc...`, and the `auth:sanctum` middleware turns it into `$request->user()`. The second argument to `createToken` is a list of **abilities**, and `$user->tokenCan('products:write')` checks them. The `StoreProductRequest` in the project uses that check in its `authorize()` method, so a customer's token cannot create products.

Authentication answers "who are you?". **Authorisation** answers "may you do this?". Laravel puts those rules in **policies**, one class per model:

```php
<?php
// app/Policies/OrderPolicy.php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    // Only the customer who placed an order may see it.
    public function view(User $user, Order $order): bool
    {
        return $order->user_id === $user->id;
    }
}
```

Laravel finds `OrderPolicy` for the `Order` model by its name. In the controller, `Gate::authorize('view', $order)` returns 403 if the method returns `false`. In Blade, `@can('view', $order) ... @endcan` hides a link the same way.

> **Common mistake:** Checking only that the user is logged in. `GET /api/orders/{order}` behind `auth:sanctum` still lets any customer read any order by changing the number in the URL. This is called **IDOR** (insecure direct object reference) and is one of the most common API flaws. Every route that loads a record by id needs an ownership check: a policy, or a query scoped to the user such as `$request->user()->orders()->findOrFail($id)`.

> **Looking ahead:** Passwords are slowly giving way to **passkeys**, which use public-key cryptography stored on the phone or laptop. In April 2026 Laravel released a first-party `laravel/passkeys` package, and its Fortify authentication backend can turn passkeys on with one feature flag. Expect passkeys to become the default sign-in option in new apps over the next few years, with passwords kept as a fallback. Design your `users` table so that a user can have several credentials, not only one password column, and make sure your Flutter app's login flow can hand off to the platform's passkey screen.

### Queues and jobs

A **job** is a class that describes one piece of slow work. Your request code **dispatches** the job, which writes it to a queue (a database table, Redis or Amazon SQS) and returns at once. A **queue worker**, a long-running `php artisan queue:work` process, takes jobs off the queue and runs them. In the hotel, this is the night shift.

```php
<?php
// app/Jobs/NotifyLowStock.php

namespace App\Jobs;

use App\Models\Product;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Backoff;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Support\Facades\Http;

#[Tries(5)]                    // give up after 5 attempts
#[Backoff([10, 60, 300])]      // wait 10 s, then 60 s, then 5 min between retries
class NotifyLowStock implements ShouldQueue
{
    use Queueable;

    // Only the model's id is stored in the queue; the model is reloaded when the job runs.
    public function __construct(public Product $product) {}

    public function handle(): void
    {
        Http::timeout(10)
            ->post(config('services.slack.stock_webhook'), [
                'text' => "Low stock: {$this->product->name} has {$this->product->stock} left",
            ])
            ->throw();         // a 4xx or 5xx response throws, so the job is retried
    }
}
```

```php
<?php

use App\Jobs\NotifyLowStock;

NotifyLowStock::dispatch($product);                              // run as soon as a worker is free
NotifyLowStock::dispatch($product)->delay(now()->addMinutes(5));  // run in 5 minutes
NotifyLowStock::dispatch($product)->onQueue('alerts');            // a named queue
```

```bash
php artisan queue:work --queue=default,alerts --tries=3 --max-jobs=1000
php artisan queue:failed     # list jobs that used up all their tries
php artisan queue:retry all  # put failed jobs back on the queue
```

Set `QUEUE_CONNECTION=redis` (or `database`) in `.env`. With `sync`, jobs run immediately inside the request, which is handy in development but defeats the purpose in production. **Laravel Horizon** adds a dashboard and auto-scaling for Redis queues.

> **Real-world example:** In a flash sale at an online store like Daraz, thousands of customers check out in the same minute. The checkout request should do only what must be correct right now: lock the product rows, check stock, save the order, all in one transaction. Everything else can go on queues: the confirmation email and SMS, the invoice PDF, the warehouse pick list and the low-stock alert. If the SMS provider is slow, jobs wait and retry with back-off, and checkout stays fast. Separate queues such as `emails` and `alerts`, each with its own workers, stop a flood of emails from delaying an urgent stock alert.

> **Common mistake:** Assuming a job runs exactly once. A worker can crash after the work is done but before the job is marked complete, and then the job runs again. Design jobs to be **idempotent**: check whether the email was already sent, or use a unique key for each payment request, so running twice does no harm. The same rule applies to the payment webhook in section 70.10.

### Events and listeners

An **event** is a message that says "this happened". **Listeners** react to it. The code that fires the event does not know who listens, so you can add a new reaction without touching checkout. In the hotel, this is the announcement board.

```php
<?php
// app/Events/OrderPlaced.php

namespace App\Events;

use App\Models\Order;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderPlaced
{
    use Dispatchable, SerializesModels;

    public function __construct(public Order $order) {}
}
```

```php
<?php
// app/Listeners/SendOrderConfirmation.php

namespace App\Listeners;

use App\Events\OrderPlaced;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Mail;

// ShouldQueue: Laravel runs handle() later, in a queue worker, not during the request.
class SendOrderConfirmation implements ShouldQueue
{
    use InteractsWithQueue;

    public int $tries = 3;          // retry up to 3 times if the mail server fails

    public function handle(OrderPlaced $event): void
    {
        $order = $event->order;
        $amount = number_format($order->total / 100, 2);

        Mail::raw(
            "Thank you! Order #{$order->id} for Rs {$amount} has been received.",
            fn ($message) => $message->to($order->user->email)->subject("Order #{$order->id} received"),
        );
    }
}
```

Laravel discovers listeners automatically: any class in `app/Listeners` with a `handle` method whose parameter is an event type is registered for that event. `OrderPlaced::dispatch($order)` fires it. For real emails, `php artisan make:mail OrderConfirmation` creates a **Mailable** class with a Blade or Markdown template, which is better than `Mail::raw`.

> **Real-world example:** A food delivery app like foodpanda could fire one `OrderPlaced` event when a customer pays. One listener sends the order to the restaurant's tablet, a second asks the rider service to find a nearby rider, a third sends the customer a push notification, and a fourth updates the live sales dashboard. Each listener is queued, so a slow push service does not hold up the restaurant. When the business later adds loyalty points, the team writes a fifth listener and the checkout code does not change.

> **Difference:** **Jobs vs events.** A **job** is a command: "resize this image", sent to one handler. An **event** is a fact: "an order was placed", which any number of listeners, or none, may react to. Dispatch a job when you know exactly what must happen. Fire an event when several independent parts of the app care about the same moment and you want to add or remove them freely.

### Scheduling and Artisan commands

**Artisan** is Laravel's command-line tool, and you can add your own commands. This one cancels orders that were never paid and puts their stock back:

```php
<?php
// app/Console/Commands/CancelUnpaidOrders.php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

#[Signature('orders:cancel-unpaid {--hours=24 : Cancel orders older than this}')]
#[Description('Cancel pending orders that were never paid and return their stock')]
class CancelUnpaidOrders extends Command
{
    public function handle(): int
    {
        $cutoff = now()->subHours((int) $this->option('hours'));
        $count = 0;

        Order::where('status', OrderStatus::Pending)
            ->where('created_at', '<', $cutoff)
            ->with('items.product')
            ->chunkById(100, function ($orders) use (&$count) {
                foreach ($orders as $order) {
                    DB::transaction(function () use ($order) {
                        foreach ($order->items as $item) {
                            $item->product->increment('stock', $item->quantity);
                        }
                        $order->update(['status' => OrderStatus::Cancelled]);
                    });
                    $count++;
                }
            });

        $this->info("Cancelled {$count} unpaid orders.");

        return self::SUCCESS;
    }
}
```

`chunkById(100, ...)` reads 100 orders at a time, so the command uses little memory even with a million rows. The **scheduler** decides when commands run. You define the schedule in PHP, and the server needs only one cron entry that runs `schedule:run` every minute:

```php
<?php
// routes/console.php

use Illuminate\Support\Facades\Schedule;

// Run by `php artisan schedule:run`, which cron calls every minute.
Schedule::command('orders:cancel-unpaid')->hourly()->withoutOverlapping();
```

```bash
# crontab -e on the server (one line for the whole app)
* * * * * cd /var/www/store && php artisan schedule:run >> /dev/null 2>&1
```

Other useful frequencies are `->dailyAt('02:00')`, `->weekdays()`, `->everyFiveMinutes()` and `->timezone('Asia/Karachi')`. `withoutOverlapping()` skips a run if the previous one is still going, and `->onOneServer()` makes sure only one server runs it when you have several.

> **Real-world example:** A **hospital** appointment system could schedule a command at 18:00 every day that finds tomorrow's appointments and queues an SMS reminder for each patient, another every five minutes that marks lab results as overdue if the lab has not uploaded them, and a nightly one that deletes expired one-time login links. Patient records are private, so each command should log only appointment ids, never names or diagnoses, and the reminder text should say "You have an appointment at 10:30" without naming the department.

The Artisan commands you will use most:

| Command | What it does |
|---|---|
| `php artisan make:model Order -mf` | Model with migration and factory |
| `php artisan make:controller Api/OrderController --api` | Controller with the five REST methods |
| `php artisan make:request StoreOrderRequest` | Form request class |
| `php artisan make:resource OrderResource` | API resource class |
| `php artisan make:job`, `make:event`, `make:listener`, `make:policy` | The classes from this section |
| `php artisan make:command CancelUnpaidOrders` | Your own Artisan command |
| `php artisan tinker` | Interactive shell with the app loaded: try Eloquent queries |
| `php artisan route:list` | Every route, its middleware and its action |
| `php artisan migrate`, `db:seed` | Run migrations and seeders |
| `php artisan queue:work`, `schedule:work` | Run jobs, run the scheduler in the foreground |
| `php artisan optimize` | Cache config, routes, events and views for production |
| `php artisan about` | PHP version, drivers and cache status of this app |

### Testing with Pest

Laravel tests boot the whole app, send fake HTTP requests and check the response and the database. In `tests/Pest.php`, the line `pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');` gives every feature test a fresh database. The test environment in `phpunit.xml` uses SQLite in memory, so tests are fast and need no database server.

```php
<?php
// tests/Feature/OrderTest.php

use App\Events\OrderPlaced;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->kurta = Product::factory()->create(['price' => 250000, 'stock' => 3]);
});

test('guests cannot place orders', function () {
    $this->postJson('/api/orders', [])->assertUnauthorized();
});

test('a customer can place an order and stock goes down', function () {
    Event::fake([OrderPlaced::class]);
    Sanctum::actingAs($this->user, ['orders:create']);

    $response = $this->postJson('/api/orders', [
        'shipping_address' => 'House 12, Street 4, Lahore',
        'items' => [['product_id' => $this->kurta->id, 'quantity' => 2]],
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.total', 500000);

    expect($this->kurta->fresh()->stock)->toBe(1);
    $this->assertDatabaseHas('order_items', ['product_id' => $this->kurta->id, 'quantity' => 2]);
    Event::assertDispatched(OrderPlaced::class);
});

test('customers cannot see other customers orders', function () {
    $order = Order::factory()->create();       // belongs to a different user
    Sanctum::actingAs($this->user);

    $this->getJson("/api/orders/{$order->id}")->assertForbidden();
});

test('unpaid orders are cancelled and stock returns', function () {
    Sanctum::actingAs($this->user);
    $this->postJson('/api/orders', [
        'shipping_address' => 'Multan',
        'items' => [['product_id' => $this->kurta->id, 'quantity' => 2]],
    ]);

    $this->travel(25)->hours();                 // move the test clock forward
    $this->artisan('orders:cancel-unpaid')
        ->expectsOutput('Cancelled 1 unpaid orders.')
        ->assertSuccessful();

    expect($this->kurta->fresh()->stock)->toBe(3);
});
```

`Sanctum::actingAs` logs a user in without a real token. `Event::fake()`, `Queue::fake()`, `Mail::fake()` and `Http::fake()` replace the real services with recorders, so a test can check that an email was queued without sending one. `$this->travel(25)->hours()` moves Laravel's clock, which makes time-based code easy to test.

### Livewire and Inertia

Laravel gives you two ways to build an interactive front end without writing a separate REST API for it.

**Livewire** lets you build dynamic pages in PHP and Blade. A component is a PHP class with public properties and a Blade view. When the user types or clicks, a small JavaScript runtime sends the change to the server, Livewire runs the PHP, re-renders the view and updates only the changed part of the page.

```php
<?php
// app/Livewire/ProductSearch.php

namespace App\Livewire;

use App\Models\Product;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class ProductSearch extends Component
{
    public string $search = '';      // public properties are synced with the browser

    public function render(): View
    {
        $products = Product::query()
            ->active()
            ->where('name', 'like', "%{$this->search}%")
            ->orderBy('name')
            ->limit(10)
            ->get();

        return view('livewire.product-search', ['products' => $products]);
    }
}
```

```html
<div>
    {{-- wire:model.live sends each keystroke (debounced) to the server --}}
    <input type="search" wire:model.live.debounce.300ms="search" placeholder="Search products">

    <ul>
        @forelse ($products as $product)
            <li wire:key="product-{{ $product->id }}">{{ $product->name }}</li>
        @empty
            <li>No products match "{{ $search }}".</li>
        @endforelse
    </ul>
</div>
```

You place it in any Blade page with a `livewire:product-search` tag. A Livewire test is as short as an API test: `Livewire::test(ProductSearch::class)->set('search', 'kurta')->assertSee('Red Kurta');`.

**Inertia** takes the other route. You keep Laravel routes and controllers, but instead of returning Blade, a controller returns a React, Vue or Svelte page component and its props. Inertia's client library swaps pages without full reloads, so it feels like a single-page app, yet there is no separate API, no client-side router and no token handling:

```php
<?php
// A controller action in an Inertia app.

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

function index(): Response
{
    return Inertia::render('Products/Index', [
        'products' => ProductResource::collection(Product::active()->paginate(12)),
    ]);
}
```

```tsx
// resources/js/pages/Products/Index.tsx
type Product = { id: number; name: string; price_formatted: string };

export default function Index({ products }: { products: { data: Product[] } }) {
  return (
    <ul>
      {products.data.map((p) => (
        <li key={p.id}>{p.name}: {p.price_formatted}</li>
      ))}
    </ul>
  );
}
```

The `laravel new` installer offers starter kits for both: React, Vue or Svelte with Inertia, or Livewire. Each includes login, registration, password reset and settings pages.

> **Difference:** **Livewire vs Inertia vs a separate SPA.** **Livewire** keeps everything in PHP and Blade, so a solo PHP developer can build interactive admin panels very quickly, but each interaction is a server round trip. **Inertia** gives you a real React or Vue front end with Laravel doing routing and data loading, which suits teams who know React and do not want to build and secure an API just for their own web app. A **separate SPA or mobile app** talking to a REST API with Sanctum tokens is the right choice when several clients, such as a Flutter app and a Next.js site, share one backend.

> **Real-world example:** A **university LMS** could use Livewire for its staff portal. A teacher types a student's roll number and sees matching students appear, enters marks in a table that saves each cell as it changes, and watches the class average update at once, all written as PHP components with no JavaScript build step. The student-facing mobile app would still use a Sanctum-protected JSON API from the same Laravel backend, so both share one set of models, validation rules and policies.

### Deployment: Forge, Cloud, a VPS and Octane

A Laravel app in production needs the same pieces whichever host you choose: Nginx or Caddy in front, PHP-FPM (or Octane) running the code, a database, Redis for cache and queues, at least one queue worker kept alive by a process manager, and one cron line for the scheduler.

| Option | What you manage | Good for |
|---|---|---|
| **Your own VPS** (Chapter 35) | Everything: OS updates, Nginx, PHP, workers | Learning, full control, lowest cost |
| **Laravel Forge** | Forge sets up and configures your own servers on DigitalOcean, Hetzner, AWS and others; you still own them | Freelancers and agencies with many client apps |
| **Laravel Cloud** (launched February 2025) | Nothing at server level; push to Git and it builds, scales and runs workers | Teams that want a managed platform |
| **Docker** (Chapter 33) | An image with PHP-FPM or FrankenPHP plus your code | Kubernetes or any container platform |

Every deploy runs the same steps, whoever runs them:

```bash
# deploy.sh, run on the server from the project folder
set -e
php artisan down --retry=60                  # maintenance page while files change
git pull origin main
composer install --no-dev --optimize-autoloader --no-interaction
php artisan migrate --force                  # --force is needed in production
php artisan optimize                         # cache config, routes, events and views
npm ci && npm run build                      # only if the app uses Vite assets
php artisan queue:restart                    # workers finish their job, then reload new code
sudo systemctl reload php8.5-fpm             # clear OPcache so new code is used
php artisan up
```

Your production `.env` must have `APP_ENV=production` and `APP_DEBUG=false`. The full Nginx, Supervisor and cron setup for the store is in section 70.10.

> **From the past:** In January 2021 **Charles Fol** of the French security firm **Ambionics** published details of a flaw in **Ignition**, the friendly error page that Laravel showed in debug mode. Ignition had a feature that offered to fix some errors with one click, and the request behind that button could be abused to write attacker-controlled data to files and, through PHP's `phar://` handling, run any code on the server, without logging in. It was tracked as **CVE-2021-3129** and fixed in Ignition 2.5.2, but scanners were soon probing the internet for Laravel sites left in debug mode. The lesson: a debug page is a developer tool, and `APP_DEBUG=true` in production hands strangers a tool that was never meant for them.

> **From the past:** In August 2018 Laravel released versions 5.5.42 and 5.6.30 to fix **CVE-2018-15133**. Laravel encrypted its cookies with the secret `APP_KEY`, and when it decrypted them it also passed the content to PHP's `unserialize()`. Anyone who knew a site's `APP_KEY` could therefore build a cookie that ran their own code on the server. The fix stopped unserialising cookie values, but the deeper risk remained: many `APP_KEY` values had been committed to public GitHub repositories along with `.env` files. The lesson: treat `APP_KEY` like a database password, never commit `.env`, and generate a new key with `php artisan key:generate` if one ever leaks.

**Octane** (section 70.6) is the next step when you need more speed. With FrankenPHP or Swoole, the framework boots once per worker instead of once per request, which often removes the largest part of the response time for simple endpoints. Switch to it only after you have measured the gain on your own app and checked it for state that leaks between requests.

> **Common mistake:** Using `env()` outside the `config/` files. After `php artisan optimize` (or `config:cache`), Laravel stops loading `.env` on each request and reads the cached config instead, so a call such as `env('PAYMENT_WEBHOOK_SECRET')` inside a controller returns `null` in production while working fine on your laptop. Read `.env` values only in `config/*.php` files and use `config('services.payments.webhook_secret')` everywhere else.

> **Looking ahead:** Laravel's hosting story has moved from "set up your own server" (Forge, 2014) through serverless on AWS Lambda (Vapor, 2019) to a fully managed platform (Laravel Cloud, 2025). The likely next steps are managed services built into that platform, such as databases, object storage and WebSocket servers, plus scale-to-zero for small apps. For you this means deployment knowledge shifts from configuring Nginx by hand to understanding what the platform does for you, which is why this chapter still shows the manual setup.

> **In one line:** Laravel gives you routing, an auto-wiring container, Eloquent, migrations, validation, resources, Blade, Sanctum, queues, events, a scheduler and testing in one consistent framework, plus Livewire or Inertia for the front end.

## 70.9 PHP and Laravel compared with TypeScript, Python and Dart

You already write TypeScript with NestJS, Python with FastAPI and Dart with Flutter. Here is the same small endpoint, "show one active product", in each.

Laravel, with route model binding and the resource from section 70.8:

```php
<?php
// routes/api.php
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Support\Facades\Route;

Route::get('/products/{product}', function (Product $product) {
    abort_unless($product->is_active, 404);
    return new ProductResource($product);
});
```

NestJS with Prisma (Chapters 23 and 31):

```typescript
// products.controller.ts
import { Controller, Get, NotFoundException, Param, ParseIntPipe } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  async show(@Param('id', ParseIntPipe) id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product || !product.isActive) throw new NotFoundException();
    return { id: product.id, name: product.name, price: product.price };
  }
}
```

FastAPI with SQLAlchemy (Chapter 26):

```python
# main.py
from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy.orm import Session

from .db import get_session
from .models import Product

app = FastAPI()


@app.get("/products/{product_id}")
def show(product_id: int, db: Session = Depends(get_session)):
    product = db.get(Product, product_id)
    if product is None or not product.is_active:
        raise HTTPException(status_code=404)
    return {"id": product.id, "name": product.name, "price": product.price}
```

Dart on the server with `shelf` and `shelf_router`, using an in-memory map to stay short:

```dart
// bin/server.dart
import 'dart:convert';

import 'package:shelf/shelf.dart';
import 'package:shelf/shelf_io.dart' as io;
import 'package:shelf_router/shelf_router.dart';

final products = {
  1: {'id': 1, 'name': 'Lawn suit', 'price': 349900, 'active': true},
};

Future<void> main() async {
  final router = Router()
    ..get('/products/<id|[0-9]+>', (Request request, String id) {
      final product = products[int.parse(id)];
      if (product == null || product['active'] != true) {
        return Response.notFound('Not found');
      }
      return Response.ok(jsonEncode(product),
          headers: {'content-type': 'application/json'});
    });

  await io.serve(router.call, 'localhost', 8080);
}
```

| Topic | PHP + Laravel | TypeScript + NestJS | Python + FastAPI | Dart (server) |
|---|---|---|---|---|
| Request model | A fresh process state per request (FPM); optional long-lived workers (Octane) | One long-lived process, event loop | Long-lived process; async event loop or thread pool | Long-lived process, event loop and isolates |
| Typing | Optional types checked at run time; PHPStan for static checks | Static types erased at run time | Optional hints; Pydantic checks at run time; mypy for static checks | Sound static types with null safety |
| Package manager | Composer, Packagist | npm or pnpm | pip or uv, PyPI | pub, pub.dev |
| ORM | Eloquent (Active Record), built in | Prisma or TypeORM, chosen by you | SQLAlchemy or SQLModel | Few mature options; often raw SQL |
| Validation | Form requests and rule arrays | `class-validator` DTOs with pipes | Pydantic models | Manual or a package |
| Dependency injection | Container that auto-wires from type hints | Module providers and decorators | `Depends()` functions | Usually manual |
| Background jobs | Queues, workers, Horizon, scheduler, all built in | BullMQ and `@nestjs/schedule`, added | Celery, RQ or ARQ, added | Added by you |
| Real-time | Reverb and Echo | Socket.IO gateways | WebSockets in Starlette | `shelf_web_socket` |
| Front end | Blade, Livewire or Inertia in the same app | A separate Next.js or React app | Usually a separate app (Django has templates) | Flutter as the client |
| Best at | Shipping a complete product quickly with one set of conventions | Large typed codebases shared with a TypeScript front end | AI and data work next to the API | Sharing models and code with a Flutter app |

Some differences matter more than the table shows:

- **Batteries included vs assemble your own.** Laravel decides the ORM, queue, mailer, cache, scheduler, auth and test tools for you, and they all work together from the first day. NestJS gives a strong structure but you pick and wire Prisma, BullMQ, Passport and the rest. Laravel is faster to start. NestJS lets you swap each part more freely.
- **Magic vs explicit code.** Laravel relies on conventions and runtime tricks: facades, model attributes that appear from database columns, listeners found by scanning folders. This saves typing but hides where things come from. Larastan and the Laravel IDE plugins close much of that gap. NestJS and FastAPI show more of the wiring in the code.
- **Concurrency.** Node and Python async handle thousands of idle connections in one process. Classic PHP handles concurrency with more worker processes, which is simple and isolates failures but uses more memory per request. For long-lived connections Laravel adds Reverb, as the NOX example in section 70.6 showed.
- **Where each one fits in your work.** Use Laravel for client projects that need an admin panel, payments and emails quickly, and for extending existing PHP systems. Keep NestJS for apps that share types with a Next.js front end. Keep FastAPI for anything near machine learning. Use Dart on the server only when sharing code with a Flutter app is worth more than the smaller ecosystem.

> **Difference:** **Eloquent (Active Record) vs Prisma (data mapper).** In Eloquent, a `Product` object knows how to load and save itself (`$product->save()`), and its fields come from the database columns at run time. In Prisma, plain typed objects carry data and a separate client (`prisma.product.update(...)`) talks to the database, with types generated from the schema file. Active Record is shorter for simple CRUD. A data mapper keeps business objects free of database code and gives stronger compile-time types.

> **Looking ahead:** The gap between PHP and TypeScript in typing keeps shrinking. Each PHP release adds type features, such as typed constants in 8.3 and property hooks in 8.4, and PHPStan and Psalm already check generics written in docblocks. Native generics are the largest missing piece. The PHP Foundation has published research on how they could work, but no design has been accepted, so expect docblock generics checked by tools to remain the practical answer for several more years.

> **In one line:** Laravel trades some explicitness for a complete, convention-driven framework, while NestJS, FastAPI and Dart give more control or better fit for typed front ends, AI work and Flutter.

## 70.10 Putting it all together: an online store API

This section completes the store API that section 70.8 built piece by piece. It is a small version of what an online store like Daraz needs: a product catalogue, a cart per customer, checkout that can never oversell, unpaid order clean-up, and a payment gateway that confirms payments through a **webhook**, a request the gateway sends to your server when a payment succeeds or fails.

```text
 Flutter app / Next.js site
      │  Bearer token (Sanctum)
      ▼
 Nginx ──► PHP-FPM ──► Laravel
                         ├── /api/products         catalogue (public)
                         ├── /api/cart             cart rows per user
                         ├── /api/checkout         lock, check stock, save
                         ├── /api/orders           own orders only (policy)
                         └── /api/webhooks/payments  HMAC check, idempotent
                         │
          PostgreSQL ◄───┤  products, cart_items, orders,
                         │  order_items, webhook_events
          Redis ◄────────┘  queue: emails, alerts
            ▲
            └── queue workers (Supervisor)  +  scheduler (cron)

 Payment gateway ──► POST /api/webhooks/payments
```

| Method and path | Who | What it does |
|---|---|---|
| `POST /api/login` | Anyone | Returns a Sanctum token |
| `GET /api/products`, `GET /api/products/{slug}` | Anyone | Active products, search, pagination |
| `GET /api/cart` | Customer | Cart lines and total |
| `PUT /api/cart/{product}`, `DELETE /api/cart/{product}` | Customer | Set a quantity or remove a line |
| `POST /api/checkout` | Customer | Turns the cart into an order |
| `GET /api/orders`, `GET /api/orders/{order}` | Customer | Own orders only |
| `POST /api/webhooks/payments` | Payment gateway | Marks an order paid |

### The cart and the migration

The new migration adds the cart table, two payment columns on `orders` and a table that remembers which webhook events were already handled:

```php
<?php
// database/migrations/2026_12_01_193714_create_cart_items_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
            $table->unique(['user_id', 'product_id']);     // one row per product per cart
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_reference')->nullable()->unique();
            $table->timestamp('paid_at')->nullable();
        });

        // Every webhook event id we have processed, so a resend is ignored.
        Schema::create('webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 30);
            $table->string('event_id');
            $table->timestamps();
            $table->unique(['provider', 'event_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_events');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['payment_reference']);
            $table->dropColumn(['payment_reference', 'paid_at']);
        });
        Schema::dropIfExists('cart_items');
    }
};
```

A small `CartItem` model has `#[Fillable(['product_id', 'quantity'])]` and a `product()` relationship, and `User` gains `cartItems(): HasMany`. The controller:

```php
<?php
// app/Http/Controllers/Api/CartController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CartController extends Controller
{
    // GET /api/cart
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()->cartItems()->with('product')->get();

        return response()->json([
            'items' => $items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'name' => $item->product->name,
                'quantity' => $item->quantity,
                'line_total' => $item->product->price * $item->quantity,
            ]),
            'total' => $items->sum(fn ($item) => $item->product->price * $item->quantity),
        ]);
    }

    // PUT /api/cart/{product}  { "quantity": 2 }  (adds, or changes the quantity)
    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1', 'max:10']]);
        abort_unless($product->is_active, 404);

        $item = $request->user()->cartItems()->updateOrCreate(
            ['product_id' => $product->id],          // find by this
            ['quantity' => $data['quantity']],         // then set this
        );

        return response()->json(['product_id' => $item->product_id, 'quantity' => $item->quantity]);
    }

    // DELETE /api/cart/{product}
    public function destroy(Request $request, Product $product): Response
    {
        $request->user()->cartItems()->where('product_id', $product->id)->delete();

        return response()->noContent();
    }
}
```

The cart never stores prices. The total is calculated from current product prices each time, and checkout copies the price into `order_items.unit_price` at the moment of sale.

### Checkout that cannot oversell

All the business rules live in one service class, so both `POST /api/orders` and `POST /api/checkout` use the same code:

```php
<?php
// app/Services/OrderService.php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Events\OrderPlaced;
use App\Exceptions\OutOfStockException;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderService
{
    /**
     * @param  list<array{product_id: int, quantity: int}>  $lines
     */
    public function place(User $user, array $lines, string $address): Order
    {
        $order = DB::transaction(function () use ($user, $lines, $address) {
            // Lock the product rows so two checkouts cannot sell the same last item.
            $products = Product::query()
                ->whereIn('id', array_column($lines, 'product_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $total = 0;
            foreach ($lines as $line) {
                $product = $products[$line['product_id']];
                if (! $product->is_active || $product->stock < $line['quantity']) {
                    throw new OutOfStockException($product->name);  // rolls back the transaction
                }
                $total += $product->price * $line['quantity'];
            }

            $order = $user->orders()->create([
                'status' => OrderStatus::Pending,
                'total' => $total,
                'shipping_address' => $address,
            ]);

            foreach ($lines as $line) {
                $product = $products[$line['product_id']];
                $product->decrement('stock', $line['quantity']);
                $order->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $line['quantity'],
                    'unit_price' => $product->price,     // copy the price: it may change later
                ]);
            }

            return $order;
        });

        OrderPlaced::dispatch($order);   // after commit, so listeners see saved data

        return $order->load('items.product');
    }
}
```

`lockForUpdate()` adds `FOR UPDATE` to the SQL in PostgreSQL and MySQL (Chapter 29). A second checkout for the same products waits until the first transaction commits, then reads the reduced stock. Throwing inside `DB::transaction` rolls everything back. The exception knows how to turn itself into a response:

```php
<?php
// app/Exceptions/OutOfStockException.php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class OutOfStockException extends RuntimeException
{
    public function __construct(public readonly string $productName)
    {
        parent::__construct("Not enough stock for {$productName}.");
    }

    // Laravel calls render() automatically when this exception is not caught.
    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()], 422);
    }
}
```

The checkout controller is short, because the service does the work:

```php
<?php
// app/Http/Controllers/Api/CheckoutController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    // POST /api/checkout  { "shipping_address": "..." }
    public function __invoke(Request $request, OrderService $orders): JsonResponse
    {
        $data = $request->validate(['shipping_address' => ['required', 'string', 'max:500']]);
        $user = $request->user();

        $lines = $user->cartItems()->get(['product_id', 'quantity'])->toArray();
        abort_if($lines === [], 422, 'Your cart is empty.');

        $order = $orders->place($user, $lines, $data['shipping_address']);
        $user->cartItems()->delete();

        return (new OrderResource($order))->response()->setStatusCode(201);
    }
}
```

### The payment webhook

The customer pays on the gateway's own page. The gateway then calls your webhook. Anyone on the internet can send a request to that URL, so the app must check three things: the request really came from the gateway, the amount matches the order, and an event that arrives twice is applied only once. Real gateways each have their own field names and signing rules, so read their documentation. The pattern below, an HMAC-SHA256 signature of the raw body in a header, is the most common one.

```php
<?php
// app/Http/Middleware/VerifyPaymentSignature.php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyPaymentSignature
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = (string) config('services.payments.webhook_secret');
        $expected = hash_hmac('sha256', $request->getContent(), $secret);
        $given = (string) $request->header('X-Signature');

        // hash_equals compares in constant time, so timing does not leak the signature.
        abort_unless($secret !== '' && hash_equals($expected, $given), 401, 'Bad signature');

        return $next($request);
    }
}
```

```php
<?php
// app/Http/Controllers/Api/PaymentWebhookController.php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PaymentWebhookController extends Controller
{
    // POST /api/webhooks/payments  (called by the payment gateway, not by users)
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'event_id' => ['required', 'string', 'max:100'],
            'order_id' => ['required', 'integer'],
            'status' => ['required', 'in:paid,failed'],
            'amount' => ['required', 'integer'],
            'reference' => ['required', 'string', 'max:100'],
        ]);

        try {
            DB::transaction(function () use ($data) {
                // A second delivery of the same event breaks this unique index and stops here.
                DB::table('webhook_events')->insert([
                    'provider' => 'gateway', 'event_id' => $data['event_id'],
                    'created_at' => now(), 'updated_at' => now(),
                ]);

                $order = Order::lockForUpdate()->findOrFail($data['order_id']);

                if ($data['status'] === 'failed' || $data['amount'] !== $order->total) {
                    Log::warning('Payment not accepted', $data);
                    return;
                }

                if ($order->status->canMoveTo(OrderStatus::Paid)) {
                    $order->update([
                        'status' => OrderStatus::Paid,
                        'payment_reference' => $data['reference'],
                        'paid_at' => now(),
                    ]);
                }
            });
        } catch (UniqueConstraintViolationException) {
            return response()->json(['message' => 'Already processed']);
        }

        return response()->json(['message' => 'OK']);   // 200 tells the gateway to stop retrying
    }
}
```

Add `'payments' => ['webhook_secret' => env('PAYMENT_WEBHOOK_SECRET')]` to `config/services.php` and the secret to `.env`. The unique index on `webhook_events` is what makes the handler idempotent: two copies of the same event arriving at the same moment cannot both insert, even on two servers. The `canMoveTo` check from the enum stops a late "paid" event from reopening a cancelled order.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa**, or a card gateway, usually retries a webhook several times if your server is slow or returns an error, and may deliver the same event more than once. An online store that marked orders paid without these checks could ship goods for a forged request, or count one payment twice. With a signature check, an amount check against the stored total, a unique event id and a status machine, the worst outcome of a retry is a harmless "Already processed". Many stores also run a scheduled command that asks the gateway for the status of any order still pending after 30 minutes, in case a webhook never arrives.

> **Common mistake:** Trusting the redirect back from the payment page. After paying, the gateway sends the customer's browser back to a URL such as `/payment/success?order=42`. Anyone can type that URL, so it must never mark an order paid. Only the signed webhook (or a server-to-server status call to the gateway) is proof of payment. The success page should only show "We are confirming your payment" and read the order's real status.

### Testing the whole flow

```php
<?php
// tests/Feature/StoreFlowTest.php

use App\Models\Product;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    config(['services.payments.webhook_secret' => 'test-secret']);
    $this->user = User::factory()->create();
    $this->lawn = Product::factory()->create(['price' => 349900, 'stock' => 5]);
    Sanctum::actingAs($this->user);
});

function signedWebhook(array $payload): array
{
    $body = json_encode($payload);

    return [$body, ['X-Signature' => hash_hmac('sha256', $body, 'test-secret')]];
}

test('cart to checkout to paid', function () {
    $this->putJson("/api/cart/{$this->lawn->id}", ['quantity' => 2])->assertOk();
    $this->getJson('/api/cart')->assertJsonPath('total', 699800);

    $orderId = $this->postJson('/api/checkout', ['shipping_address' => 'Gulberg, Lahore'])
        ->assertCreated()
        ->json('data.id');

    expect($this->user->cartItems()->count())->toBe(0)
        ->and($this->lawn->fresh()->stock)->toBe(3);

    [$body, $headers] = signedWebhook([
        'event_id' => 'evt_1', 'order_id' => $orderId, 'status' => 'paid',
        'amount' => 699800, 'reference' => 'TXN-555',
    ]);

    $this->call('POST', '/api/webhooks/payments', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_SIGNATURE' => $headers['X-Signature'],
    ], $body)->assertOk()->assertJsonPath('message', 'OK');

    $this->getJson("/api/orders/{$orderId}")->assertJsonPath('data.status', 'paid');

    // The gateway sends the same event again: nothing changes.
    $this->call('POST', '/api/webhooks/payments', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_SIGNATURE' => $headers['X-Signature'],
    ], $body)->assertOk()->assertJsonPath('message', 'Already processed');
});

test('a webhook with a bad signature is refused', function () {
    $this->postJson('/api/webhooks/payments', ['event_id' => 'x'], ['X-Signature' => 'nope'])
        ->assertUnauthorized();
});

test('checkout with an empty cart fails', function () {
    $this->postJson('/api/checkout', ['shipping_address' => 'Karachi'])->assertStatus(422);
});
```

`$this->call(...)` sends the exact raw body that was signed, as a real gateway would. The full project suite, including the tests from section 70.8 and a few more not printed here, reports `Tests: 18 passed (52 assertions)`.

### Running it in production

On an Ubuntu VPS (Chapter 35), Nginx serves the `public/` folder and sends PHP requests to FPM. Add HTTPS with Certbot as Chapter 35 shows.

```nginx
# /etc/nginx/sites-available/store
server {
    listen 80;
    server_name store.example.pk;
    root /var/www/store/public;        # only public/ is reachable from the web
    index index.php;
    charset utf-8;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    location / {
        try_files $uri $uri/ /index.php?$query_string;   # everything else goes to Laravel
    }

    location ~ ^/index\.php(/|$) {
        fastcgi_pass unix:/run/php/php8.5-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;
    }

    location ~ /\.(?!well-known).* {
        deny all;                      # never serve .env, .git and other dot files
    }
}
```

Size the FPM pool to your memory. If each worker uses about 60 MB and you can give PHP 2 GB, about 30 workers fit:

```ini
; /etc/php/8.5/fpm/pool.d/www.conf (the lines you change)
pm = dynamic
pm.max_children = 30        ; hard limit: requests queue up beyond this
pm.start_servers = 6
pm.min_spare_servers = 4
pm.max_spare_servers = 10
pm.max_requests = 1000      ; recycle a worker after 1000 requests
```

**Supervisor** keeps the queue workers running and restarts them if they crash:

```ini
; /etc/supervisor/conf.d/store-worker.conf
[program:store-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/store/artisan queue:work redis --queue=default,alerts --tries=3 --max-time=3600
user=www-data
numprocs=2
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
stopwaitsecs=3600
redirect_stderr=true
stdout_logfile=/var/www/store/storage/logs/worker.log
```

Then add the scheduler's cron line from section 70.8, run the deploy script, and check `https://store.example.pk/up`, the health route Laravel adds by default, from your uptime monitor.

> **Looking ahead:** This store can grow without a rewrite. Product search can move to Laravel Scout with Meilisearch or Elasticsearch (Chapter 47), the live order tracking page can use Reverb broadcasts, and the admin panel can be built with Livewire or a package such as Filament. When traffic grows, the same code can run on Octane, more FPM servers behind a load balancer, or Laravel Cloud. The parts that keep it correct at any size are the ones in this section: one transaction per checkout, row locks for stock, idempotent webhooks and queued side effects.

> **In one line:** A real store API needs a cart, a locked and transactional checkout, a signed and idempotent payment webhook, queued side effects, tests for each rule, and a production setup of Nginx, PHP-FPM, Supervisor and cron.

## PHP and Laravel cheat sheet

| PHP syntax | Meaning |
|---|---|
| `declare(strict_types=1);` | No silent scalar conversions in this file |
| `$a . $b`, `"Hi {$name}"` | Join strings, interpolate |
| `['a', 'b']`, `['k' => 1]` | List, map (both are arrays) |
| `fn ($x) => $x * 2` | Arrow function, captures outer variables by value |
| `function () use ($x) { }` | Closure with explicit capture |
| `strtoupper(...)` | First-class callable |
| `$x \|> trim(...)` | Pipe operator (8.5) |
| `match ($v) { 1, 2 => 'a', default => 'b' }` | Strict, returning `switch` |
| `$a ?? $b`, `$a ??= $b`, `$o?->p` | Null coalescing, null assign, nullsafe |
| `f(name: 'x')` | Named argument |
| `public function __construct(public int $id) {}` | Constructor promotion |
| `readonly class Money`, `public private(set) $s` | Immutable class, asymmetric visibility (8.4) |
| `enum Status: string { case Paid = 'paid'; }` | Backed enum; `Status::from('paid')` |
| `trait T { }` then `use T;` | Copy shared methods into a class |
| `#[Attr]` | Attribute, read through reflection |
| `===`, `!==` | Strict comparison: always use these |

| Laravel task | Code or command |
|---|---|
| New project, add API and Sanctum | `laravel new app`, `php artisan install:api` |
| Route with model binding | `Route::get('/p/{product:slug}', [C::class, 'show'])` |
| Validate | `$request->validate([...])` or a form request, then `$request->validated()` |
| Query | `Product::active()->where('price', '<', 1000)->paginate(20)` |
| Avoid N+1 | `Order::with('items.product')->get()` |
| Transaction and lock | `DB::transaction(fn () => Product::lockForUpdate()->find($id))` |
| JSON shape | `new ProductResource($p)`, `ProductResource::collection($list)` |
| Authorise | `Gate::authorize('view', $order)` with a policy |
| Token | `$user->createToken('phone', ['orders:create'])->plainTextToken` |
| Queue work | `Job::dispatch($model)`, `php artisan queue:work` |
| Event | `OrderPlaced::dispatch($order)`, listener with `ShouldQueue` |
| Schedule | `Schedule::command('x')->hourly()` in `routes/console.php` |
| Test fakes | `Queue::fake()`, `Mail::fake()`, `Http::fake()`, `Sanctum::actingAs($u)` |
| Production | `composer install --no-dev -o`, `migrate --force`, `optimize`, `queue:restart` |

## Chapter summary

- PHP began in 1994 as small tools for putting code inside HTML. PHP 7 roughly doubled its speed, and PHP 8 added the JIT, union types, `match`, named arguments, attributes, enums, readonly classes, property hooks and the pipe operator.
- Install PHP and Composer with `php.new`, system packages, Herd or Docker. In production, Nginx passes requests to a pool of **PHP-FPM** workers, and **OPcache** keeps compiled code in memory.
- Write modern PHP with `declare(strict_types=1)`, typed parameters and properties, `===`, `match`, and integer money. The PHP array is an ordered map that works as both list and dictionary and is copied on write.
- Model domains with constructor promotion, readonly value objects, backed enums, interfaces, traits and attributes. Throw specific exceptions, let the framework handle the rest, and use `?->` and `??` for null safety.
- Classic PHP is **shared-nothing**: each request starts clean. Concurrency comes from more workers, queues, `Http::pool()` and `Concurrency::run()`. Fibers, FrankenPHP and Octane add long-lived and asynchronous options, which require code without hidden global state.
- **Composer** installs packages, writes `composer.lock` and generates the PSR-4 autoloader. **Pest** or PHPUnit, **PHPStan** with Larastan, and **Pint** keep code correct and consistent.
- **Laravel** gives routing with model binding, an auto-wiring container, **Eloquent** with relationships and casts, migrations, factories, form requests, API resources, Blade, **Sanctum** tokens and policies, queues, events, the scheduler, Artisan and test fakes in one framework.
- **Livewire** builds interactive pages in PHP and Blade. **Inertia** pairs Laravel with React, Vue or Svelte pages without a separate API.
- Deploy with your own VPS, Forge, Laravel Cloud or Docker. Always set `APP_DEBUG=false`, keep `.env` and `APP_KEY` secret, run `migrate --force`, `optimize` and `queue:restart`, and keep workers alive with Supervisor.
- A store API stays correct through one transaction per checkout, row locks on stock, prices copied into order lines, signed and idempotent webhooks, and queued side effects, all covered by feature tests.

## Key terms

| Term | Simple meaning |
|---|---|
| PHP-FPM | The process manager that keeps a pool of PHP workers for web requests |
| OPcache | A cache that keeps compiled PHP bytecode in memory between requests |
| JIT | A compiler that turns hot bytecode into machine code while the program runs |
| `strict_types` | A per-file setting that stops PHP from silently converting scalar types |
| Shared-nothing | Each request runs in clean memory, sharing nothing with other requests |
| Backed enum | An enum whose cases have string or integer values for storage |
| Constructor promotion | Declaring and assigning properties in the constructor's parameter list |
| Trait | A reusable bundle of methods copied into a class with `use` |
| Attribute | Metadata in `#[...]` that code reads through reflection |
| Property hook | A `get` or `set` block attached to a property (PHP 8.4) |
| Fiber | A function that can pause and resume with its own stack (PHP 8.1) |
| Composer | PHP's per-project package manager and autoloader generator |
| PSR-4 | The standard that maps a namespace prefix to a folder |
| Service container | Laravel's dependency injection system that builds classes from type hints |
| Facade | A static-looking proxy to an object in the container, such as `DB::` |
| Eloquent | Laravel's Active Record ORM: one model class per table |
| Route model binding | Laravel loading a model from a URL parameter automatically |
| Mass assignment | Setting many model fields from an array; limited by `#[Fillable]` |
| N+1 query | One query for a list plus one more query for every item in it |
| Migration | A versioned PHP class that changes the database schema |
| Form request | A class that authorises and validates a request before the controller runs |
| API resource | A class that turns a model into the exact JSON the API returns |
| Blade | Laravel's template language; `{{ }}` escapes output |
| Sanctum | Laravel's package for API tokens and SPA cookie authentication |
| Policy | A class holding the authorisation rules for one model |
| Job / queue worker | A unit of background work / the process that runs jobs |
| Event / listener | A "this happened" message / a class that reacts to it |
| Scheduler | Laravel's cron-like system defined in PHP, driven by one cron line |
| Livewire | Interactive components written in PHP and Blade |
| Inertia | A bridge that renders React, Vue or Svelte pages from Laravel controllers |
| Octane | A Laravel package that keeps the app in memory across requests |
| Webhook | An HTTP request another service sends to your app when something happens |
| Idempotent | Safe to run more than once with the same result |

## Exercises

1. Install PHP 8.5 and Composer. Run `php -m` and `php --ini` for the CLI, then write a `phpinfo()` page served by the built-in server and compare its loaded `php.ini` with the CLI one.
2. Write a script that reads a CSV of products (`name,price,stock`), keeps rows with stock above zero using `array_filter`, and prints them as a JSON list. Make sure the output is a JSON array, not an object.
3. Extend the `OrderStatus` enum from section 70.4 with `Refunded`. Update `canMoveTo` and `label`, and write Pest tests that check every allowed and forbidden move.
4. Turn the `Money` class into a small Composer library with PSR-4 autoloading, PHPUnit or Pest tests, PHPStan at level 8 and Pint. Add a GitHub Actions workflow that runs all three.
5. Use `Http::pool()` to request three public APIs at once and print the time taken. Compare it with calling them one after another.
6. Create a new Laravel project and add `Category` with a many-to-many relationship to `Product`. Write a migration for the pivot table, a factory, and an endpoint `GET /api/categories/{category:slug}/products`.
7. Turn on `Model::preventLazyLoading()`, write a loop that triggers an N+1 query, read the exception, and fix it with eager loading. Use `DB::listen` or Laravel Telescope to count the queries before and after.
8. Write a form request for product reviews: rating 1 to 5, text up to 1,000 characters, and a rule that a customer may review only a product they have bought. Test each rule.
9. Add `PATCH /api/orders/{order}/cancel` for customers. Use a policy so only the owner can cancel, allow it only from `Pending`, and return the stock in a transaction.
10. Build a queued job that generates a PDF invoice when an order becomes paid, with three tries and back-off. Test it with `Queue::fake()` and then with a real worker and Redis.
11. Add a scheduled command that emails each admin a daily sales summary at 09:00 Asia/Karachi time. Test the command with `$this->travelTo(...)` and `Mail::fake()`.
12. Build the `ProductSearch` Livewire component, then build the same page with Inertia and React. Write down which one was faster to build and which one would suit a Flutter team better, and why.
13. Deploy the store API to a VPS with Nginx, PHP-FPM, PostgreSQL, Redis, Supervisor and cron. Confirm that `/up` responds, that `.env` cannot be downloaded, and that `APP_DEBUG` is off.
14. Write a script that sends the same signed webhook to your store 20 times in parallel. Prove that the order is marked paid once and that `webhook_events` has one row.

## Interview questions

> **Interview:** How does PHP handle web requests compared with Node.js, and what are the trade-offs?

With PHP-FPM, a pool of worker processes waits for requests from Nginx. Each worker handles one request from start to finish, may block on the database freely, and throws away everything the request created when it ends. Node.js runs one long-lived process with an event loop and handles many requests at once by never blocking. PHP's shared-nothing model isolates failures and memory leaks and scales out simply, but each worker uses tens of megabytes, so it handles fewer concurrent connections per server and is a poor fit for many long-lived WebSockets. Laravel adds Octane to keep the app in memory and Reverb for WebSockets when those limits matter.

> **Interview:** What does `declare(strict_types=1)` do, and why would you use it?

It makes scalar type declarations strict for function calls made from that file. Without it, PHP converts values to fit, so passing `"15"` to an `int` parameter quietly becomes `15`, and some invalid strings are converted in surprising ways. With it, a wrong type throws a `TypeError` at the call, which shows the bug where it happens. It applies per file and only to calls made from that file, so I add it to every file, usually enforced by Pint, together with PHPStan for static checks.

> **Interview:** What is the N+1 query problem in Eloquent and how do you prevent it?

It happens when code loads a list of models with one query and then reads a relationship on each one inside a loop, so Eloquent lazily runs one extra query per item. One hundred orders with their users become 101 queries. The fix is eager loading with `with('user')` or `load('user')`, which loads all related rows in one extra query. I also turn on `Model::preventLazyLoading()` outside production so lazy loading throws an exception during development, and I use `whenLoaded` in API resources so they never trigger queries on their own.

> **Interview:** What is mass assignment and how does Laravel protect against it?

Mass assignment is setting many model attributes at once from an array, as in `Product::create($request->all())`. If every column can be set this way, a user can add fields such as `is_admin` or `price` to the request and change them. Laravel only allows the columns listed as fillable, through the `#[Fillable]` attribute or the `$fillable` property, and ignores or rejects the rest. I add a second layer by passing `$request->validated()` instead of `$request->all()`, so only fields with validation rules reach the model.

> **Interview:** How would you stop two customers from buying the last item at the same time?

I would do the stock check and the stock update in one database transaction and lock the product rows first, with `lockForUpdate()`, which adds `SELECT ... FOR UPDATE`. The second checkout then waits until the first commits and reads the reduced stock, so it fails cleanly instead of overselling. An alternative is an atomic conditional update such as `UPDATE products SET stock = stock - 2 WHERE id = ? AND stock >= 2` and checking how many rows changed. I would keep the transaction short and move emails and other slow work to queued listeners after the commit.

> **Interview:** How do you make a payment webhook handler safe?

First I verify that the request came from the gateway, usually by computing an HMAC of the raw body with a shared secret and comparing it with the signature header using `hash_equals`. Then I validate the payload and check the amount and currency against the order stored in my database, never trusting the amount the client saw. To make it idempotent, I record each event id in a table with a unique index inside the same transaction as the order update, so retries and duplicates do nothing. I also check the order's state machine, return 200 quickly, and move slow follow-up work to a queue. I never treat the browser redirect from the payment page as proof of payment.

> **Interview:** When would you use a queued job versus an event with listeners in Laravel?

I use a job when one specific piece of work must happen, such as generating an invoice or calling an external API, and the code that dispatches it knows exactly what it wants. I use an event when something meaningful happened in the domain, such as an order being placed, and several independent parts of the system may want to react: email, SMS, analytics, loyalty points. Listeners can be queued, so both run in the background. Events keep the checkout code free of knowledge about every reaction, but they make the flow harder to follow, so I use them where that decoupling is actually needed.

> **Interview:** What changes when you move a Laravel app to Octane?

Under Octane the application boots once per worker and stays in memory for many requests, so the per-request boot cost disappears and throughput usually rises. The cost is that state is no longer wiped between requests. Static properties, singletons that hold the current user or request, and arrays that grow over time leak data between users or use more memory over time. I would audit the code and packages for such state, inject the request instead of storing it, set `--max-requests` so workers recycle, and load-test before switching production.

> **Interview:** How would you choose between Laravel and NestJS for a new client project?

I would look at the team, the clients and the product. Laravel suits a small team or a freelancer who must deliver authentication, an admin panel, payments, emails, queues and scheduled jobs quickly, because all of those are built in and follow one set of conventions, and many clients already host PHP. NestJS suits a team that writes TypeScript across the stack, wants to share types with a Next.js front end, or needs many long-lived connections. For AI-heavy features I might add a FastAPI service beside either one. I would also weigh who will maintain the code after I leave and what the client can host.

> **Interview:** Which Laravel production settings and steps are essential for security?

`APP_ENV=production` and `APP_DEBUG=false`, because debug pages expose code, environment values and have been used for remote code execution in the past. A strong, secret `APP_KEY`, and `.env` never committed or served: Nginx should use `public/` as the web root and deny dot files. HTTPS everywhere, secure session cookies, rate limits on login, CSRF protection on web routes, policies on every record-level route, and validated input with fillable lists. I also run `composer audit` in CI, keep PHP and Laravel on supported versions, and read config only through `config()` so cached configuration works.
