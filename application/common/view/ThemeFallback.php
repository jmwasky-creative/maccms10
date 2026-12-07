<?php
namespace app\common\view;

/**
 * Think 模板的一層父主題回落。
 * 子主題檔案優先；沒有的頁面和 include 才讀父主題同相對路徑。
 * 相對路徑含 .. 時不回落，避免模板名跳出主題目錄。
 */
class ThemeFallback
{
    /**
     * @param string $viewRoot   子主題 html 目錄
     * @param string $parentRoot 父主題 html 目錄，空字串表示不回落
     * @param string $relative   相對於 html 目錄的檔名（可含副檔名）
     * @return string|false 可讀檔案的真實路徑
     */
    public static function locateRelative($viewRoot, $parentRoot, $relative)
    {
        $relative = str_replace('\\', '/', (string) $relative);
        $relative = ltrim($relative, '/');
        if ($relative === '' || strpos($relative, '..') !== false) {
            return false;
        }

        $child = rtrim(str_replace('\\', '/', (string) $viewRoot), '/') . '/' . $relative;
        if (is_file($child)) {
            $real = realpath($child);
            return $real !== false ? $real : $child;
        }

        $parentRoot = (string) $parentRoot;
        if ($parentRoot === '') {
            return false;
        }
        $parent = rtrim(str_replace('\\', '/', $parentRoot), '/') . '/' . $relative;
        if (is_file($parent)) {
            $real = realpath($parent);
            return $real !== false ? $real : $parent;
        }
        return false;
    }

    /**
     * 把「子主題絕對/相對路徑上不存在的模板」換成父主題同名檔。
     *
     * @param string $template  已經拼好的子主題模板路徑
     * @param string $viewRoot
     * @param string $parentRoot
     * @return string 找到則為父主題檔，否則原樣返回
     */
    public static function fallbackFile($template, $viewRoot, $parentRoot)
    {
        if (!is_string($template) || $template === '' || is_file($template)) {
            return (string) $template;
        }
        $parentRoot = (string) $parentRoot;
        $viewRoot = (string) $viewRoot;
        if ($parentRoot === '' || $viewRoot === '') {
            return $template;
        }

        $viewNorm = rtrim(str_replace('\\', '/', $viewRoot), '/') . '/';
        $tplNorm = str_replace('\\', '/', $template);
        if (strpos($tplNorm, $viewNorm) !== 0) {
            $realView = realpath($viewRoot);
            if (!$realView) {
                return $template;
            }
            $viewNorm = rtrim(str_replace('\\', '/', $realView), '/') . '/';
            if (strpos($tplNorm, $viewNorm) !== 0) {
                return $template;
            }
        }

        $rel = substr($tplNorm, strlen($viewNorm));
        $found = self::locateRelative(rtrim($viewNorm, '/'), $parentRoot, $rel);
        return $found ? $found : $template;
    }
}
