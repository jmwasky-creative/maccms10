<?php
return array (
  'default_skin' => 'default',
  'allow_user_skin' => '1',
  'apple_layout' => 
  array (
    'preset' => 'editorial',
    'navPosition' => 'top',
    'navItems' => 
    array (
      0 => 
      array (
        'id' => 'home',
        'label' => '首页',
        'to' => '/',
        'visible' => true,
      ),
      1 => 
      array (
        'id' => 'feed',
        'label' => '剧场',
        'to' => '/feed',
        'visible' => true,
      ),
      2 => 
      array (
        'id' => 'browse',
        'label' => '片库',
        'to' => '/browse',
        'visible' => true,
      ),
      3 => 
      array (
        'id' => 'search',
        'label' => '搜索',
        'to' => '/search',
        'visible' => true,
      ),
      4 => 
      array (
        'id' => 'profile',
        'label' => '我的',
        'to' => '/profile',
        'visible' => true,
      ),
    ),
    'heroAlign' => 'center',
    'buttonShape' => 'pill',
    'heroButtons' => 
    array (
      0 => 
      array (
        'id' => 'play',
        'label' => '立即播放',
        'variant' => 'primary',
        'visible' => true,
      ),
      1 => 
      array (
        'id' => 'detail',
        'label' => '进一步了解',
        'variant' => 'secondary',
        'visible' => true,
      ),
      2 => 
      array (
        'id' => 'theater',
        'label' => '红果剧场',
        'variant' => 'ghost',
        'visible' => true,
      ),
      3 => 
      array (
        'id' => 'favorite',
        'label' => '加入收藏',
        'variant' => 'ghost',
        'visible' => false,
      ),
    ),
    'quickDockPosition' => 'hero-bottom',
    'quickActions' => 
    array (
      0 => 
      array (
        'id' => 'feed',
        'label' => '红果剧场 · 上下滑刷短剧',
        'to' => '/feed',
        'visible' => true,
      ),
      1 => 
      array (
        'id' => 'square',
        'label' => '短剧广场',
        'to' => '/feed?tab=square',
        'visible' => true,
      ),
      2 => 
      array (
        'id' => 'browse',
        'label' => '探索全部片库',
        'to' => '/browse',
        'visible' => true,
      ),
      3 => 
      array (
        'id' => 'short-cat',
        'label' => '短剧频道',
        'to' => '/browse',
        'visible' => true,
      ),
    ),
    'homeSections' => 
    array (
      0 => 'hero',
      1 => 'bento',
      2 => 'continue',
      3 => 'recommend',
      4 => 'hot',
      5 => 'categories',
    ),
  ),
);
