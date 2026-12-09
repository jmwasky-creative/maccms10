<?php

namespace app\common\util;

/**
 * 独立 Web 前端（web/）皮肤与苹果风格按钮布局配置管理
 * 配置保存在 application/extra/webapp.php
 */
class WebAppConfig
{
    public static function allowedSkins()
    {
        return ['default', 'gold', 'aurora', 'light', 'apple'];
    }

    public static function preset($name = 'editorial')
    {
        $defaultNav = [
            ['id' => 'home', 'label' => '首页', 'to' => '/', 'visible' => true],
            ['id' => 'feed', 'label' => '剧场', 'to' => '/feed', 'visible' => true],
            ['id' => 'browse', 'label' => '片库', 'to' => '/browse', 'visible' => true],
            ['id' => 'search', 'label' => '搜索', 'to' => '/search', 'visible' => true],
            ['id' => 'profile', 'label' => '我的', 'to' => '/profile', 'visible' => true],
        ];

        $defaultQuick = [
            ['id' => 'feed', 'label' => '红果剧场 · 上下滑刷短剧', 'to' => '/feed', 'visible' => true],
            ['id' => 'square', 'label' => '短剧广场', 'to' => '/feed?tab=square', 'visible' => true],
            ['id' => 'browse', 'label' => '探索全部片库', 'to' => '/browse', 'visible' => true],
            ['id' => 'short-cat', 'label' => '短剧频道', 'to' => '/browse', 'visible' => true],
        ];

        if ($name === 'tv-plus') {
            return [
                'preset' => 'tv-plus',
                'navPosition' => 'top-left',
                'navItems' => $defaultNav,
                'heroAlign' => 'left',
                'buttonShape' => 'pill',
                'heroButtons' => [
                    ['id' => 'play', 'label' => '立即播放', 'variant' => 'primary', 'visible' => true],
                    ['id' => 'favorite', 'label' => '加入收藏', 'variant' => 'secondary', 'visible' => true],
                    ['id' => 'detail', 'label' => '影片详情', 'variant' => 'ghost', 'visible' => true],
                    ['id' => 'theater', 'label' => '红果剧场', 'variant' => 'ghost', 'visible' => true],
                ],
                'quickDockPosition' => 'hero-bottom',
                'quickActions' => $defaultQuick,
                'homeSections' => ['hero', 'continue', 'bento', 'recommend', 'hot', 'categories'],
            ];
        }

        if ($name === 'compact') {
            $compactQuick = $defaultQuick;
            foreach ($compactQuick as &$q) {
                $q['visible'] = ($q['id'] === 'feed' || $q['id'] === 'browse');
            }
            unset($q);

            return [
                'preset' => 'compact',
                'navPosition' => 'dock',
                'navItems' => $defaultNav,
                'heroAlign' => 'center',
                'buttonShape' => 'rounded',
                'heroButtons' => [
                    ['id' => 'play', 'label' => '立即播放', 'variant' => 'primary', 'visible' => true],
                    ['id' => 'detail', 'label' => '了解更多', 'variant' => 'secondary', 'visible' => true],
                    ['id' => 'theater', 'label' => '红果剧场', 'variant' => 'ghost', 'visible' => false],
                    ['id' => 'favorite', 'label' => '收藏', 'variant' => 'ghost', 'visible' => false],
                ],
                'quickDockPosition' => 'floating-bottom',
                'quickActions' => $compactQuick,
                'homeSections' => ['hero', 'bento', 'continue', 'recommend', 'hot', 'categories'],
            ];
        }

        return [
            'preset' => 'editorial',
            'navPosition' => 'top',
            'navItems' => $defaultNav,
            'heroAlign' => 'center',
            'buttonShape' => 'pill',
            'heroButtons' => [
                ['id' => 'play', 'label' => '立即播放', 'variant' => 'primary', 'visible' => true],
                ['id' => 'detail', 'label' => '进一步了解', 'variant' => 'secondary', 'visible' => true],
                ['id' => 'theater', 'label' => '红果剧场', 'variant' => 'ghost', 'visible' => true],
                ['id' => 'favorite', 'label' => '加入收藏', 'variant' => 'ghost', 'visible' => false],
            ],
            'quickDockPosition' => 'hero-bottom',
            'quickActions' => $defaultQuick,
            'homeSections' => ['hero', 'bento', 'continue', 'recommend', 'hot', 'categories'],
        ];
    }

    public static function defaults()
    {
        return [
            'default_skin' => 'default',
            'allow_user_skin' => '1',
            'apple_layout' => self::preset('editorial'),
        ];
    }

    private static function cleanLabel($val, $fallback)
    {
        $text = trim(strip_tags((string)$val));
        if ($text === '') {
            return $fallback;
        }
        if (function_exists('mb_substr')) {
            return mb_substr($text, 0, 24, 'UTF-8');
        }
        return substr($text, 0, 24);
    }

    private static function mergeOrderedItems($rawList, array $defaults, array $allowedVariants = [])
    {
        $defMap = [];
        foreach ($defaults as $item) {
            $defMap[$item['id']] = $item;
        }

        $result = [];
        $seen = [];
        if (is_array($rawList)) {
            foreach ($rawList as $entry) {
                if (!is_array($entry)) {
                    continue;
                }
                $id = isset($entry['id']) ? (string)$entry['id'] : '';
                if (!isset($defMap[$id]) || isset($seen[$id])) {
                    continue;
                }
                $seen[$id] = true;
                $def = $defMap[$id];
                $item = $def;
                $item['label'] = self::cleanLabel($entry['label'] ?? '', $def['label']);
                if (isset($entry['visible'])) {
                    $item['visible'] = (bool)$entry['visible'];
                }
                if (!empty($allowedVariants) && isset($entry['variant'])) {
                    $v = (string)$entry['variant'];
                    if (in_array($v, $allowedVariants, true)) {
                        $item['variant'] = $v;
                    }
                }
                $result[] = $item;
            }
        }

        foreach ($defaults as $def) {
            if (!isset($seen[$def['id']])) {
                $result[] = $def;
            }
        }

        return $result;
    }

    public static function sanitize($raw)
    {
        $base = self::defaults();
        if (!is_array($raw)) {
            return $base;
        }

        $skin = isset($raw['default_skin']) ? trim((string)$raw['default_skin']) : $base['default_skin'];
        if (!in_array($skin, self::allowedSkins(), true)) {
            $skin = $base['default_skin'];
        }

        $allowUserSkin = '1';
        if (isset($raw['allow_user_skin'])) {
            $v = $raw['allow_user_skin'];
            $allowUserSkin = ($v === true || (string)$v === '1' || $v === 1) ? '1' : '0';
        }

        $rawLayout = isset($raw['apple_layout']) && is_array($raw['apple_layout']) ? $raw['apple_layout'] : [];
        $presetName = isset($rawLayout['preset']) ? (string)$rawLayout['preset'] : 'editorial';
        if (!in_array($presetName, ['editorial', 'tv-plus', 'compact'], true)) {
            $presetName = 'editorial';
        }
        $presetDef = self::preset($presetName);

        $navPosition = isset($rawLayout['navPosition']) ? (string)$rawLayout['navPosition'] : $presetDef['navPosition'];
        if (!in_array($navPosition, ['top', 'top-left', 'dock'], true)) {
            $navPosition = $presetDef['navPosition'];
        }

        $heroAlign = isset($rawLayout['heroAlign']) ? (string)$rawLayout['heroAlign'] : $presetDef['heroAlign'];
        if (!in_array($heroAlign, ['center', 'left'], true)) {
            $heroAlign = $presetDef['heroAlign'];
        }

        $buttonShape = isset($rawLayout['buttonShape']) ? (string)$rawLayout['buttonShape'] : $presetDef['buttonShape'];
        if (!in_array($buttonShape, ['pill', 'rounded'], true)) {
            $buttonShape = $presetDef['buttonShape'];
        }

        $quickDockPosition = isset($rawLayout['quickDockPosition']) ? (string)$rawLayout['quickDockPosition'] : $presetDef['quickDockPosition'];
        if (!in_array($quickDockPosition, ['hero-bottom', 'floating-bottom', 'hidden'], true)) {
            $quickDockPosition = $presetDef['quickDockPosition'];
        }

        $navItems = self::mergeOrderedItems($rawLayout['navItems'] ?? null, $presetDef['navItems']);
        $heroButtons = self::mergeOrderedItems(
            $rawLayout['heroButtons'] ?? null,
            $presetDef['heroButtons'],
            ['primary', 'secondary', 'ghost']
        );
        $quickActions = self::mergeOrderedItems($rawLayout['quickActions'] ?? null, $presetDef['quickActions']);

        $validSections = ['hero', 'bento', 'continue', 'recommend', 'hot', 'categories'];
        $homeSections = [];
        $seenSec = [];
        if (isset($rawLayout['homeSections']) && is_array($rawLayout['homeSections'])) {
            foreach ($rawLayout['homeSections'] as $sec) {
                $s = (string)$sec;
                if (in_array($s, $validSections, true) && !isset($seenSec[$s])) {
                    $seenSec[$s] = true;
                    $homeSections[] = $s;
                }
            }
        }
        foreach ($presetDef['homeSections'] as $sec) {
            if (!isset($seenSec[$sec])) {
                $homeSections[] = $sec;
            }
        }

        return [
            'default_skin' => $skin,
            'allow_user_skin' => $allowUserSkin,
            'apple_layout' => [
                'preset' => $presetName,
                'navPosition' => $navPosition,
                'navItems' => $navItems,
                'heroAlign' => $heroAlign,
                'buttonShape' => $buttonShape,
                'heroButtons' => $heroButtons,
                'quickDockPosition' => $quickDockPosition,
                'quickActions' => $quickActions,
                'homeSections' => $homeSections,
            ],
        ];
    }

    public static function get()
    {
        $file = APP_PATH . 'extra/webapp.php';
        if (is_file($file)) {
            $data = include $file;
            if (is_array($data)) {
                return self::sanitize($data);
            }
        }
        return self::defaults();
    }

    public static function save($raw)
    {
        $clean = self::sanitize($raw);
        return mac_arr2file(APP_PATH . 'extra/webapp.php', $clean);
    }

    public static function toApiPayload($cfg = null)
    {
        $data = is_array($cfg) ? self::sanitize($cfg) : self::get();
        return [
            'default_skin' => $data['default_skin'],
            'allow_user_skin' => ($data['allow_user_skin'] === '1'),
            'apple_layout' => $data['apple_layout'],
        ];
    }
}
