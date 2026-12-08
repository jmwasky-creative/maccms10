<?php
/**
 * Parent-theme file lookup used by the short-drama Think theme.
 * Run: php tests/regression/shortdrama_theme_fallback.php
 */
require dirname(__DIR__, 2) . '/application/common/view/ThemeFallback.php';

use app\common\view\ThemeFallback;

$root = sys_get_temp_dir() . '/sd-fallback-' . getmypid();
$child = $root . '/child';
$parent = $root . '/parent';
@mkdir($child . '/vod', 0777, true);
@mkdir($parent . '/vod', 0777, true);
@mkdir($parent . '/public', 0777, true);
file_put_contents($child . '/vod/play.html', 'child-play');
file_put_contents($parent . '/vod/play.html', 'parent-play');
file_put_contents($parent . '/vod/search.html', 'parent-search');
file_put_contents($parent . '/public/head.html', 'parent-head');

$fail = 0;
function expect($label, $cond)
{
    global $fail;
    if (!$cond) {
        fwrite(STDERR, "FAIL $label\n");
        $fail++;
        return;
    }
    fwrite(STDOUT, "ok $label\n");
}

$play = ThemeFallback::locateRelative($child, $parent, 'vod/play.html');
expect('child wins', $play && strpos(file_get_contents($play), 'child-play') !== false);

$search = ThemeFallback::locateRelative($child, $parent, 'vod/search.html');
expect('parent fallback', $search && strpos(file_get_contents($search), 'parent-search') !== false);

$missing = ThemeFallback::locateRelative($child, $parent, 'vod/nope.html');
expect('missing is false', $missing === false);

$dot = ThemeFallback::locateRelative($child, $parent, '../parent/public/head.html');
expect('dotdot rejected', $dot === false);

$noParent = ThemeFallback::locateRelative($child, '', 'vod/search.html');
expect('no parent', $noParent === false);

$fb = ThemeFallback::fallbackFile($child . '/vod/search.html', $child, $parent);
expect('fallbackFile', $fb && is_file($fb) && strpos(file_get_contents($fb), 'parent-search') !== false);

$keep = ThemeFallback::fallbackFile($child . '/vod/play.html', $child, $parent);
expect('existing file unchanged', $keep === $child . '/vod/play.html');

if ($fail) {
    exit(1);
}
echo "shortdrama theme fallback ok\n";
