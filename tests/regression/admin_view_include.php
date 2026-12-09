<?php
/**
 * 后台 view_new 的 include 使用 ../../../application/admin/view_new/...
 * 从后台模板目录爬回项目根。template.view_path 在后台会被设成前台主题目录，
 * 这段相对路径不能再拼到主题下面，否则 browser_ie_block 找不到，登录页空白。
 */
define('APP_PATH', dirname(__DIR__, 2) . '/application/');
define('ROOT_PATH', dirname(__DIR__, 2) . '/');
require ROOT_PATH . 'thinkphp/base.php';

function resolve_include($viewPath, $name)
{
    $tpl = new think\Template([
        'view_path'   => $viewPath,
        'view_suffix' => 'html',
        'tpl_cache'   => false,
    ]);
    $ref = new ReflectionMethod($tpl, 'parseTemplateFile');
    $ref->setAccessible(true);
    return $ref->invoke($tpl, $name);
}

$adminFile = realpath(ROOT_PATH . 'application/admin/view_new/public/browser_ie_block.html');
$themeFile = realpath(ROOT_PATH . 'template/default/html/public/head.html');
if (!$adminFile || !$themeFile) {
    throw new RuntimeException('fixture template missing');
}

$resolved = resolve_include(
    'template/__no_such_theme__/html/extra/',
    '../../../application/admin/view_new/public/browser_ie_block'
);
if ($resolved !== $adminFile) {
    throw new RuntimeException('admin include resolved to ' . var_export($resolved, true));
}
if (strpos(str_replace('\\', '/', $resolved), '/template/') !== false) {
    throw new RuntimeException('admin include still sits under a frontend theme: ' . $resolved);
}

$theme = resolve_include('template/default/html/', 'public/head');
if ($theme !== $themeFile) {
    throw new RuntimeException('theme include resolved to ' . var_export($theme, true));
}

try {
    resolve_include(
        'template/default/html/',
        '../../../application/admin/view_new/../../database'
    );
    throw new RuntimeException('path traversal include was accepted');
} catch (think\exception\TemplateNotFoundException $e) {
    // 剩余路径里还有 ../ 时不能当成后台模板加载。
}

echo "ok\n";
