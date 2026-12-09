<?php

namespace app\api\controller;

use think\Controller;
use think\Cache;
use think\Db;
use think\Request;
use think\Validate;
use app\common\util\SlidingWindowIpLimiter;
class Vod extends Base
{
    use PublicApi;
    public function __construct()
    {
        parent::__construct();
        $this->check_config();

    }

    public function index()
    {

    }

    /**
     *  获取视频列表
     *
     * @param Request $request
     * @return \think\response\Json
     */
    public function get_list(Request $request)
    {
        // 参数校验
        $param = $request->param();
        $validate = validate($request->controller());
        if (!$validate->scene($request->action())->check($param)) {
            return json([
                'code' => 1001,
                'msg'  => '参数错误: ' . $validate->getError(),
            ]);
        }
        $offset = isset($param['offset']) ? (int)$param['offset'] : 0;
        $limit = isset($param['limit']) ? (int)$param['limit'] : 20;
        // 查询条件组装（与前台分类一致：父类下视频多为子类 type_id + 父类 type_id_1）
        $where = [];
        $where['vod_status'] = ['eq', 1];
        if (isset($param['type_id'])) {
            $tid = (int)$param['type_id'];
            if ($tid > 0) {
                $where['type_id|type_id_1'] = ['eq', $tid];
            }
        }
        if (isset($param['id'])) {
            $where['vod_id'] = (int)$param['id'];
        }
//        if (isset($param['type_id_1'])) {
//            $where['type_id_1'] = (int)$param['type_id_1'];
//        }
        if (!empty($param['vod_letter'])) {
            $where['vod_letter'] = $param['vod_letter'];
        }
        if (isset($param['vod_tag']) && strlen($param['vod_tag']) > 0) {
            $where['vod_tag'] = ['like', '%' . $this->format_sql_string($param['vod_tag']) . '%'];
        }
        if (isset($param['vod_name']) && strlen($param['vod_name']) > 0) {
            $where['vod_name'] = ['like', '%' . $this->format_sql_string($param['vod_name']) . '%'];
        }
        if (isset($param['vod_blurb']) && strlen($param['vod_blurb']) > 0) {
            $where['vod_blurb'] = ['like', '%' . $this->format_sql_string($param['vod_blurb']) . '%'];
        }
        if (isset($param['vod_class']) && strlen($param['vod_class']) > 0) {
            $where['vod_class'] = ['like', '%' . $this->format_sql_string($param['vod_class']) . '%'];
        }
        if (isset($param['vod_area']) && strlen($param['vod_area']) > 0) {
            $where['vod_area'] = $this->format_sql_string($param['vod_area']);
        }
        if (isset($param['vod_year']) && strlen($param['vod_year']) > 0) {
            $where['vod_year'] = $this->format_sql_string($param['vod_year']);
        }
        if (isset($param['vod_lang']) && strlen($param['vod_lang']) > 0) {
            $where['vod_lang'] = $this->format_sql_string($param['vod_lang']);
        }
        if (isset($param['vod_level']) && strlen($param['vod_level']) > 0) {
            $where['vod_level'] = ['in', $this->format_sql_string($param['vod_level'])];
        }
        if (isset($param['vod_state']) && strlen($param['vod_state']) > 0) {
            $where['vod_state'] = $this->format_sql_string($param['vod_state']);
        }
        if (isset($param['vod_isend']) && strlen($param['vod_isend']) > 0) {
            $where['vod_isend'] = (int)$param['vod_isend'];
        }
        if (isset($param['vod_actor']) && strlen($param['vod_actor']) > 0) {
            $an = $this->format_sql_string($param['vod_actor']);
            if (strlen($an) > 0) {
                $where['vod_actor'] = ['like', mac_like_arr($an), 'OR'];
            }
        }
        // 数据获取
        $total = model('Vod')->getCountByCond($where);
        $list = [];
        if ($total > 0) {
            // 排序
            $order = "vod_time DESC";
            if (!empty($param['orderby'])) {
                $order = 'vod_' . $param['orderby'] . " DESC";
            }
            $field = 'vod_id,vod_en,vod_name,vod_sub,vod_pic,vod_actor,vod_hits,vod_hits_day,vod_hits_week,vod_hits_month,vod_time,vod_remarks,vod_duration,vod_score,vod_area,vod_year,vod_class,vod_lang,vod_version,vod_state,vod_blurb,vod_points_play,vod_isend,type_id,type_id_1';
//            $list = model('Vod')->getListByCond($offset, $limit, $where, $order, $field, []);
            $list = model('Vod')->getListByCond($offset, $limit, $where, $order, $field);
            mac_vod_rows_episode_remarks($list);

            // 补充 vod_pic、vod_link；主题「进播放页」时补充 vod_play_link（与 mac_url_vod_play 一致，避免前端拼 URL 与伪静态不一致）
            $playlinkOn = mac_tpl_vod_playlink_on();
            foreach ($list as &$v) {
                $v['vod_pic'] = mac_url_img($v['vod_pic'] ?? '');
                $v['vod_link'] = mac_url_vod_detail($v);
                if ($playlinkOn) {
                    $v['vod_play_link'] = mac_url_vod_play($v, ['sid' => 1, 'nid' => 1]);
                } else {
                    $v['vod_play_link'] = '';
                }
            }
            unset($v);

            // 与 model Vod::listData 一致：mac_get_vip_exclusive_type_ids()（会员组播放权限 popedom 3）
            mac_append_type_is_vip_exclusive_for_rows($list);
        }
        // 返回
        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'offset' => $offset,
                'limit'  => $limit,
                'total'  => $total,
                'rows'   => $list,
            ],
        ]);
    }

    /**
     * 视频详细信息
     *
     * @param Request $request
     * @return \think\response\Json
     * @throws \think\db\exception\DataNotFoundException
     * @throws \think\db\exception\ModelNotFoundException
     * @throws \think\exception\DbException
     */
    public function get_detail(Request $request)
    {
        $param = $request->param();
        $validate = validate($request->controller());
        if (!$validate->scene($request->action())->check($param)) {
            return json([
                'code' => 1001,
                'msg'  => '参数错误: ' . $validate->getError(),
            ]);
        }

        // 只返回已上架内容（下架 / 资源检测停用的不对外）
        $res = Db::table('mac_vod')->where(['vod_id' => $param['vod_id'], 'vod_status' => 1, 'vod_recycle_time' => 0])->find();
        if (empty($res)) {
            return json(['code' => 1001, 'msg' => lang('obtain_err')]);
        }

        // 处理图片 URL
        $res['vod_pic'] = mac_url_img($res['vod_pic']);
        $res['vod_pic_thumb'] = mac_url_img($res['vod_pic_thumb'] ?? '');
        $res['vod_pic_slide'] = mac_url_img($res['vod_pic_slide'] ?? '');
        $res['vod_link'] = mac_url_vod_detail($res);

        // 解析播放源列表 vod_play_list
        $playList = [];
        if (!empty($res['vod_play_from']) && !empty($res['vod_play_url'])) {
            $playerConfig = config('vodplayer') ?: (config('maccms.player') ?: []);
            $froms = explode('$$$', $res['vod_play_from']);
            $urls = explode('$$$', $res['vod_play_url']);
            foreach ($froms as $k => $from) {
                $from = trim($from);
                if (empty($from)) continue;
                $episodes = [];
                $urlStr = isset($urls[$k]) ? $urls[$k] : '';
                if (!empty($urlStr)) {
                    $parts = explode('#', $urlStr);
                    foreach ($parts as $idx => $part) {
                        $part = trim($part);
                        if (empty($part)) continue;
                        $arr = explode('$', $part);
                        $episodes[] = [
                            'name' => isset($arr[0]) ? $arr[0] : '第' . ($idx + 1) . '集',
                            'url'  => isset($arr[1]) ? $arr[1] : $arr[0],
                        ];
                    }
                }
                $show = $from;
                if (isset($playerConfig[$from]) && !empty($playerConfig[$from]['show'])) {
                    $show = $playerConfig[$from]['show'];
                }
                $playList[] = [
                    'from'        => $from,
                    'player_info' => ['show' => $show, 'from' => $from],
                    'urls'        => $episodes,
                ];
            }
        }
        $res['vod_play_list'] = $playList;

        // 解析下载源列表
        $downList = [];
        if (!empty($res['vod_down_from']) && !empty($res['vod_down_url'])) {
            $froms = explode('$$$', $res['vod_down_from']);
            $urls = explode('$$$', $res['vod_down_url']);
            foreach ($froms as $k => $from) {
                $from = trim($from);
                if (empty($from)) continue;
                $episodes = [];
                $urlStr = isset($urls[$k]) ? $urls[$k] : '';
                if (!empty($urlStr)) {
                    $parts = explode('#', $urlStr);
                    foreach ($parts as $idx => $part) {
                        $part = trim($part);
                        if (empty($part)) continue;
                        $arr = explode('$', $part);
                        $episodes[] = [
                            'name' => isset($arr[0]) ? $arr[0] : '下载' . ($idx + 1),
                            'url'  => isset($arr[1]) ? $arr[1] : $arr[0],
                        ];
                    }
                }
                $downList[] = [
                    'from' => $from,
                    'urls' => $episodes,
                ];
            }
        }
        $res['vod_down_list'] = $downList;

        // 清理原始大字段（可选）
        unset($res['vod_play_url'], $res['vod_play_server'], $res['vod_play_note']);
        unset($res['vod_down_url'], $res['vod_down_server'], $res['vod_down_note']);

        // 与 get_list / model Vod 一致：mac_get_vip_exclusive_type_ids()
        $detailWrap = [$res];
        mac_append_type_is_vip_exclusive_for_rows($detailWrap);
        $res = $detailWrap[0];

        $uid = (int) ($GLOBALS['user']['user_id'] ?? 0);
        $vid = (int) ($res['vod_id'] ?? 0);
        $fav = mac_user_fav_state($uid, 1, $vid);
        $res['is_fav'] = $fav['is_fav'];
        $res['fav_ulog_id'] = $fav['fav_ulog_id'];
        $res['user_has_up'] = mac_user_has_digg(1, $vid);
        $res = $this->maskContentPwd($res, 'vod');

        // 返回
        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => $res
        ]);
    }

    /**
     * 获取视频的年份
     *
     * @return \think\response\Json
     * @throws \think\db\exception\DataNotFoundException
     * @throws \think\db\exception\ModelNotFoundException
     * @throws \think\exception\DbException
     */
    public function get_year(Request $request)
    {
        $param = $request->param();
        $validate = validate($request->controller());
        if (!$validate->scene($request->action())->check($param)) {
            return json([
                'code' => 1001,
                'msg'  => '参数错误: ' . $validate->getError(),
            ]);
        }

        $result = Db::table('mac_vod')->distinct(true)->field('vod_year')->where(['type_id|type_id_1' => (int)$param['type_id_1'], 'vod_status' => 1])->select();
        $return = [];
        foreach ($result as $index => $item) {
            if (!empty($item['vod_year'])){
                array_push($return,$item['vod_year']);
            }
        }
        // 返回
        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total'  => count($return),
                'rows'   => $return,
            ],
        ]);
    }

    /**
     * 获取该视频类型名称
     *
     * @return \think\response\Json
     * @throws \think\db\exception\DataNotFoundException
     * @throws \think\db\exception\ModelNotFoundException
     * @throws \think\exception\DbException
     */
    public function get_class(Request $request)
    {
        $param = $request->param();
        $validate = validate($request->controller());
        if (!$validate->scene($request->action())->check($param)) {
            return json([
                'code' => 1001,
                'msg'  => '参数错误: ' . $validate->getError(),
            ]);
        }

        $result = Db::table('mac_vod')->distinct(true)->field('vod_class')->where(['type_id|type_id_1' => (int)$param['type_id_1'], 'vod_status' => 1])->select();
        $return = [];
        foreach ($result as $index => $item) {
            if (!empty($item['vod_class'])){
                array_push($return,$item['vod_class']);
            }
        }
        // 返回
        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total'  => count($return),
                'rows'   => $return,
            ],
        ]);
    }

    /**
     * 获取该视频类型的地区
     *
     * @return \think\response\Json
     * @throws \think\db\exception\DataNotFoundException
     * @throws \think\db\exception\ModelNotFoundException
     * @throws \think\exception\DbException
     */
    public function get_area(Request $request)
    {
        $param = $request->param();
        $validate = validate($request->controller());
        if (!$validate->scene($request->action())->check($param)) {
            return json([
                'code' => 1001,
                'msg'  => '参数错误: ' . $validate->getError(),
            ]);
        }

        $result = Db::table('mac_vod')->distinct(true)->field('vod_area')->where(['type_id|type_id_1' => (int)$param['type_id_1'], 'vod_status' => 1])->select();
        $return = [];
        foreach ($result as $index => $item) {
            if (!empty($item['vod_area'])){
                array_push($return,$item['vod_area']);
            }
        }
        // 返回
        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total'  => count($return),
                'rows'   => $return,
            ],
        ]);
    }

    /**
     * 获取 Banner 推荐影片
     * 对应首页 Banner 轮播区，取推荐等级高的影片
     *
     * @param Request $request
     * @return \think\response\Json
     *
     * 参数说明:
     *   num   - 可选，数量，默认5
     *   start - 可选，偏移量，默认0（换一换分页）
     *   level - 可选，推荐等级，默认9，多个用逗号分隔
     */
    public function get_banner(Request $request)
    {
        $param = $request->param();
        list($num, $start) = $this->clampNumStart($param, 5);
        $level = isset($param['level']) ? trim($param['level']) : '9';

        $where = [];
        $where['vod_status'] = ['eq', 1];
        $where['vod_level'] = ['in', $level];

        $list = Db::table('mac_vod')
            ->field('vod_id,vod_name,vod_sub,vod_pic,vod_pic_slide,vod_actor,vod_director,vod_score,vod_content,vod_blurb,vod_remarks,vod_duration,vod_year,vod_area,vod_class,vod_lang,vod_version,vod_state,vod_points_play,type_id,type_id_1')
            ->where($where)
            ->order('vod_time desc')
            ->limit($start, $num)
            ->select();
        mac_vod_rows_episode_remarks($list);

        $userId = intval($GLOBALS['user']['user_id'] ?? 0);
        $favMap = [];
        if ($userId > 0 && !empty($list)) {
            $vodIds = [];
            foreach ($list as $v) {
                if (!empty($v['vod_id'])) {
                    $vodIds[] = intval($v['vod_id']);
                }
            }
            if (!empty($vodIds)) {
                $favRows = model('Ulog')->where([
                    'user_id' => $userId,
                    'ulog_type' => 2,
                    'ulog_rid' => ['in', array_values(array_unique($vodIds))],
                ])->column('ulog_id', 'ulog_rid');
                if (is_array($favRows)) {
                    $favMap = $favRows;
                }
            }
        }

        foreach ($list as &$v) {
            $v['vod_pic'] = mac_url_img($v['vod_pic']);
            $v['vod_pic_slide'] = mac_url_img($v['vod_pic_slide']);
            $v['vod_link'] = mac_url_vod_detail($v);
            $vodId = intval($v['vod_id'] ?? 0);
            $favUid = isset($favMap[$vodId]) ? intval($favMap[$vodId]) : 0;
            $v['is_fav'] = $favUid > 0 ? 1 : 0;
            $v['fav_uid'] = $favUid;
            // 清理 HTML 标签
            $v['vod_content'] = strip_tags($v['vod_content']);
            if (mb_strlen($v['vod_content']) > 100) {
                $v['vod_content'] = mb_substr($v['vod_content'], 0, 100) . '...';
            }
        }
        unset($v);
        mac_append_type_is_vip_exclusive_for_rows($list);

        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total' => count($list),
                'rows'  => $list,
            ],
        ]);
    }

    /**
     * 获取热门推荐影片
     * 对应首页热门推荐 Tab 区块，按月度点击量排序
     *
     * @param Request $request
     * @return \think\response\Json
     *
     * 参数说明:
     *   num     - 可选，数量，默认6
     *   type_id - 可选，分类ID，不传则查全站
     *   start   - 可选，偏移量，默认0
     *   level   - 可选，推荐等级筛选，多个用逗号分隔，如 "1,2,3,4,5,6,7,8,9"
     *   by      - 可选，排序字段，默认 hits_month，可选: hits,hits_day,hits_week,hits_month,score,time
     */
    public function get_hot(Request $request)
    {
        $param = $request->param();
        list($num, $start) = $this->clampNumStart($param, 6);
        $typeId = isset($param['type_id']) ? (int)$param['type_id'] : 0;
        $level = isset($param['level']) ? trim($param['level']) : '';
        $by = isset($param['by']) ? trim($param['by']) : 'hits_month';

        // 验证排序字段
        $allowBy = ['hits', 'hits_day', 'hits_week', 'hits_month', 'score', 'time'];
        if (!in_array($by, $allowBy)) {
            $by = 'hits_month';
        }

        $where = [];
        $where['vod_status'] = ['eq', 1];
        if ($typeId > 0) {
            // 同时匹配 type_id 和 type_id_1（父分类）
            $where['type_id|type_id_1'] = ['eq', $typeId];
        }
        if (!empty($level)) {
            $where['vod_level'] = ['in', $level];
        }

        $list = Db::table('mac_vod')
            ->field('vod_id,vod_name,vod_sub,vod_pic,vod_actor,vod_director,vod_score,vod_remarks,vod_duration,vod_year,vod_area,vod_class,vod_lang,vod_version,vod_state,vod_blurb,vod_time,vod_hits_month,type_id,type_id_1')
            ->where($where)
            ->order('vod_' . $by . ' desc')
            ->limit($start, $num)
            ->select();
        mac_vod_rows_episode_remarks($list);

        foreach ($list as &$v) {
            $v['vod_pic'] = mac_url_img($v['vod_pic']);
            $v['vod_time_text'] = date('m-d', $v['vod_time']);
            $v['vod_link'] = mac_url_vod_detail($v);
        }
        unset($v);
        mac_append_type_is_vip_exclusive_for_rows($list);

        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total' => count($list),
                'rows'  => $list,
            ],
        ]);
    }

    /**
     * 按分类获取最新影片
     * 对应首页各分类区块的最新影片列表
     *
     * @param Request $request
     * @return \think\response\Json
     *
     * 参数说明:
     *   type_id - 必须，分类ID
     *   num     - 可选，数量，默认24
     *
     * info.today_new_count：当前分类（含子类）下，vod_time_add 或 vod_time 任一落在服务器当天自然日内的条数（去重按行，每条视频计 1）
     */
    public function get_latest_by_type(Request $request)
    {
        $param = $request->param();
        if (empty($param['type_id'])) {
            return json(['code' => 1001, 'msg' => '参数错误: type_id 必须']);
        }
        $typeId = (int)$param['type_id'];
        list($num, $start) = $this->clampNumStart($param, 24);

        $typeIds = mac_vod_type_filter_ids_for_list($typeId);
        if (empty($typeIds)) {
            return json([
                'code' => 1,
                'msg'  => '获取成功',
                'info' => ['total' => 0, 'today_new_count' => 0, 'rows' => []],
            ]);
        }

        $cacheFlag = $GLOBALS['config']['app']['cache_flag'] ?? 'maccms';
        $cacheTime = (int)($GLOBALS['config']['app']['cache_time'] ?? 0);
        $idsForKey = $typeIds;
        sort($idsForKey, SORT_NUMERIC);
        $cacheKey = $cacheFlag . '_api_vod_latest_by_type_' . md5($typeId . '_' . $num . '_' . $start . '_' . implode(',', $idsForKey) . '_' . date('Y-m-d'));
        if (!empty($GLOBALS['config']['app']['cache_core']) && $cacheTime > 0) {
            $cached = Cache::get($cacheKey);
            if (is_array($cached) && isset($cached['code'])) {
                return json($cached);
            }
        }

        // 仅列表所需字段；去掉 vod_director、vod_trysee 等，减轻行缓冲与 IO
        $fields = 'vod_id,vod_name,vod_sub,vod_pic,vod_actor,vod_score,vod_remarks,vod_duration,vod_year,vod_area,vod_class,vod_lang,vod_version,vod_state,vod_blurb,vod_time,vod_isend,vod_points_play,type_id,type_id_1';

        $list = Db::table('mac_vod')
            ->field($fields)
            ->where('vod_status', 1)
            ->where('type_id', 'in', $typeIds)
            ->order('vod_time', 'desc')
            ->limit($start, $num)
            ->select();
        mac_vod_rows_episode_remarks($list);

        foreach ($list as &$v) {
            $v['vod_pic'] = mac_url_img($v['vod_pic']);
            $v['vod_time_text'] = date('m-d', $v['vod_time']);
            $v['vod_link'] = mac_url_vod_detail($v);
        }
        unset($v);
        mac_append_type_is_vip_exclusive_for_rows($list);

        $dayStart = (int)strtotime('today');
        $dayEnd = (int)strtotime('tomorrow');
        $todayNewCount = (int)Db::table('mac_vod')
            ->where('vod_status', 1)
            ->where('type_id', 'in', $typeIds)
            ->where(function ($query) use ($dayStart, $dayEnd) {
                $query->where(function ($q) use ($dayStart, $dayEnd) {
                    $q->where('vod_time_add', '>=', $dayStart)->where('vod_time_add', '<', $dayEnd);
                })->whereOr(function ($q) use ($dayStart, $dayEnd) {
                    $q->where('vod_time', '>=', $dayStart)->where('vod_time', '<', $dayEnd);
                });
            })
            ->count();

        $payload = [
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total'             => count($list),
                'today_new_count'   => $todayNewCount,
                'rows'              => $list,
            ],
        ];
        if (!empty($GLOBALS['config']['app']['cache_core']) && $cacheTime > 0) {
            Cache::set($cacheKey, $payload, $cacheTime);
        }

        return json($payload);
    }

    /**
     * 获取排行榜数据
     * 对应首页热播排行榜区块
     *
     * @param Request $request
     * @return \think\response\Json
     *
     * 参数说明:
     *   type_id - 可选，分类ID，不传则查全站
     *   num     - 可选，数量，默认10
     *   by      - 可选，排序字段，默认 hits_month
     */
    public function get_rank(Request $request)
    {
        $param = $request->param();
        $typeId = isset($param['type_id']) ? (int)$param['type_id'] : 0;
        list($num, $start) = $this->clampNumStart($param, 10);
        $by = isset($param['by']) ? trim($param['by']) : 'hits_month';

        $allowBy = ['hits', 'hits_day', 'hits_week', 'hits_month', 'score', 'time'];
        if (!in_array($by, $allowBy)) {
            $by = 'hits_month';
        }

        $where = [];
        $where['vod_status'] = ['eq', 1];
        if ($typeId > 0) {
            $where['type_id|type_id_1'] = ['eq', $typeId];
        }

        $list = Db::table('mac_vod')
            ->field('vod_id,vod_name,vod_pic,vod_score,vod_remarks,vod_duration,vod_hits,vod_hits_day,vod_hits_week,vod_hits_month,vod_year,vod_area,vod_class,vod_lang,vod_version,vod_state,vod_isend,vod_points_play,type_id,type_id_1')
            ->where($where)
            ->order('vod_' . $by . ' desc')
            ->limit($start, $num)
            ->select();
        mac_vod_rows_episode_remarks($list);

        foreach ($list as $k => &$v) {
            $v['vod_pic'] = mac_url_img($v['vod_pic']);
            $v['rank'] = $k + 1;
            $v['vod_link'] = mac_url_vod_detail($v);
        }
        unset($v);
        mac_append_type_is_vip_exclusive_for_rows($list);

        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'total' => count($list),
                'rows'  => $list,
            ],
        ]);
    }

    /**
     * 更新/获取点击数
     * api.php/vod/update_hits?id=1&type=update
     * type: update=更新并返回; 默认=只获取
     */
    public function update_hits(Request $request)
    {
        $param = $request->param();
        $id = intval($param['id'] ?? 0);
        if ($id < 1) return json(['code' => 1001, 'msg' => '参数错误']);
        $where = ['vod_id' => $id];
        $field = 'vod_hits,vod_hits_day,vod_hits_week,vod_hits_month,vod_time_hits';
        $res = model('Vod')->infoData($where, $field);
        if ($res['code'] > 1) return json($res);
        $info = $res['info'];
        if ($param['type'] == 'update') {
            $update = [
                'vod_hits'       => $info['vod_hits'],
                'vod_hits_day'   => $info['vod_hits_day'],
                'vod_hits_week'  => $info['vod_hits_week'],
                'vod_hits_month' => $info['vod_hits_month'],
            ];
            $new = getdate();
            $old = getdate($info['vod_time_hits']);
            if ($new['year'] == $old['year'] && $new['mon'] == $old['mon']) {
                $update['vod_hits_month']++;
            } else {
                $update['vod_hits_month'] = 1;
            }
            $ws = mktime(0,0,0,$new["mon"],$new["mday"],$new["year"]) - ($new["wday"] * 86400);
            $we = mktime(23,59,59,$new["mon"],$new["mday"],$new["year"]) + ((6-$new["wday"])*86400);
            if ($info['vod_time_hits'] >= $ws && $info['vod_time_hits'] <= $we) {
                $update['vod_hits_week']++;
            } else {
                $update['vod_hits_week'] = 1;
            }
            if ($new['year']==$old['year'] && $new['mon']==$old['mon'] && $new['mday']==$old['mday']) {
                $update['vod_hits_day']++;
            } else {
                $update['vod_hits_day'] = 1;
            }
            $update['vod_hits'] += 1;
            $update['vod_time_hits'] = time();
            model('Vod')->where($where)->update($update);
            return json(['code' => 1, 'msg' => 'ok', 'data' => [
                'hits' => $update['vod_hits'], 'hits_day' => $update['vod_hits_day'],
                'hits_week' => $update['vod_hits_week'], 'hits_month' => $update['vod_hits_month'],
            ]]);
        }
        return json(['code' => 1, 'msg' => 'ok', 'data' => [
            'hits' => $info['vod_hits'], 'hits_day' => $info['vod_hits_day'],
            'hits_week' => $info['vod_hits_week'], 'hits_month' => $info['vod_hits_month'],
        ]]);
    }

    /**
     * 影片顶/踩
     * api.php/vod/digg?id=1&type=up
     * type: up=顶; down=踩; 仅查询不传type
     */
    public function digg(Request $request)
    {
        $ip = mac_get_client_ip();
        $rl = SlidingWindowIpLimiter::checkHit($ip, 'vod_digg', 60, 30, 'vod_digg_rl');
        if (empty($rl['allowed'])) {
            return json(['code' => 1429, 'msg' => sprintf(lang('anti_scrape/rate_limited'), intval($rl['retry_after']))]);
        }

        $param = $request->param();
        $id = intval($param['id'] ?? 0);
        if ($id < 1) return json(['code' => 1001, 'msg' => '参数错误']);
        $where = ['vod_id' => $id];
        $model = model('Vod');
        $type = trim($param['type'] ?? '');
        if ($type) {
            $cookie = 'vod-digg-' . $id;
            if (!empty(cookie($cookie))) return json(['code' => 1002, 'msg' => lang('index/haved')]);
            if ($type == 'up') { $model->where($where)->setInc('vod_up'); cookie($cookie, 't', 30); }
            elseif ($type == 'down') { $model->where($where)->setInc('vod_down'); cookie($cookie, 't', 30); }
        }
        $res = $model->infoData($where, 'vod_up,vod_down');
        if ($res['code'] > 1) return json($res);
        return json(['code' => 1, 'msg' => 'ok', 'data' => ['up' => $res['info']['vod_up'] ?? 0, 'down' => $res['info']['vod_down'] ?? 0]]);
    }

    /**
     * 影片评分
     * api.php/vod/update_score?id=1&score=8
     * score: 1-10 评分值；不传只获取当前评分
     */
    public function update_score(Request $request)
    {
        $param = $request->param();
        $id = intval($param['id'] ?? 0);
        if ($id < 1) return json(['code' => 1001, 'msg' => '参数错误']);
        $where = ['vod_id' => $id];
        $res = model('Vod')->infoData($where, 'vod_score,vod_score_num,vod_score_all');
        if ($res['code'] > 1) return json($res);
        $info = $res['info'];
        $score = intval($param['score'] ?? 0);
        if ($score > 0) {
            $cookie = 'vod-score-' . $id;
            if (!empty(cookie($cookie))) return json(['code' => 1002, 'msg' => lang('index/haved')]);
            $num = intval($info['vod_score_num']) + 1;
            $all = intval($info['vod_score_all']) + $score;
            $avg = number_format($all / $num, 1, '.', '');
            model('Vod')->where($where)->update(['vod_score_num' => $num, 'vod_score_all' => $all, 'vod_score' => $avg]);
            cookie($cookie, 't', 30);
            return json(['code' => 1, 'msg' => lang('score_ok'), 'data' => ['score' => $avg, 'score_num' => $num, 'score_all' => $all]]);
        }
        return json(['code' => 1, 'msg' => 'ok', 'data' => ['score' => $info['vod_score'] ?? 0, 'score_num' => $info['vod_score_num'] ?? 0, 'score_all' => $info['vod_score_all'] ?? 0]]);
    }

    /**
     * 搜索建议/自动完成
     * api.php/vod/suggest?wd=战狼&limit=10
     */
    public function suggest(Request $request)
    {
        return $this->jsonSuggestByKind($request, 'vod');
    }

    /**
     * 验证播放/下载密码
     * api.php/vod/verify_pwd?id=1&pwd=123&type=4
     * type: 1=访问密码 4=播放密码 5=下载密码
     */
    public function verify_pwd(Request $request)
    {
        $param = $request->param();
        $id = intval($param['id'] ?? 0);
        $type = intval($param['type'] ?? 0);
        $pwd = trim($param['pwd'] ?? '');
        if ($id < 1 || empty($pwd) || !in_array($type, [1, 4, 5])) return json(['code' => 1001, 'msg' => lang('param_err')]);
        $key = '1-' . $type . '-' . $id;
        if (session($key) == '1') return json(['code' => 1002, 'msg' => lang('index/pwd_repeat')]);
        if (mac_get_time_span("last_pwd") < 5) return json(['code' => 1003, 'msg' => lang('index/pwd_frequently')]);
        $res = model('Vod')->infoData(['vod_id' => ['eq', $id]]);
        if ($res['code'] > 1) return json(['code' => 1011, 'msg' => $res['msg']]);
        $pwdMap = [1 => 'vod_pwd', 4 => 'vod_pwd_play', 5 => 'vod_pwd_down'];
        if ($res['info'][$pwdMap[$type]] != $pwd) return json(['code' => 1012, 'msg' => lang('pass_err')]);
        session($key, '1');
        return json(['code' => 1, 'msg' => 'ok']);
    }

    /**
     * 获取播放页信息（含源列表、权限检查）
     * api.php/vod/get_play_info?id=1&sid=1&nid=1
     */
    public function get_play_info(Request $request)
    {
        $param = $request->param();
        $id  = intval($param['id'] ?? 0);
        $sid = intval($param['sid'] ?? 1);
        $nid = intval($param['nid'] ?? 1);
        if ($id < 1) return json(['code' => 1001, 'msg' => '参数错误: id 必须']);
        $where = ['vod_id' => $id, 'vod_status' => ['eq', 1]];
        $res = model('Vod')->infoData($where);
        if ($res['code'] > 1) return json($res);
        $info = $res['info'];
        // 解析播放源
        $playList = mac_play_list(
            $info['vod_play_from'] ?? '', $info['vod_play_url'] ?? '',
            $info['vod_play_server'] ?? '', $info['vod_play_note'] ?? '', 'play'
        );
        // 取当前集播放地址
        $currentPlay = $playList[$sid]['urls'][$nid] ?? null;
        return json(['code' => 1, 'msg' => 'ok', 'info' => [
            'vod_id'    => intval($info['vod_id']),
            'vod_name'  => $info['vod_name'] ?? '',
            'vod_pic'   => mac_url_img($info['vod_pic'] ?? ''),
            'vod_remarks' => $info['vod_remarks'] ?? '',
            'vod_score' => $info['vod_score'] ?? '',
            'vod_copyright' => intval($info['vod_copyright'] ?? 0),
            'vod_points_play' => intval($info['vod_points_play'] ?? 0),
            'vod_pwd_play'  => !empty($info['vod_pwd_play']) ? 1 : 0,
            'type_id'   => intval($info['type_id'] ?? 0),
            'play_list' => $playList,
            'current'   => $currentPlay,
            'sid'       => $sid,
            'nid'       => $nid,
            'play_url'  => mac_url_vod_play($info, ['sid' => $sid, 'nid' => $nid]),
        ]]);
    }

    /**
     * 获取下载页信息
     * api.php/vod/get_down_info?id=1&sid=1&nid=1
     */
    public function get_down_info(Request $request)
    {
        $param = $request->param();
        $id  = intval($param['id'] ?? 0);
        $sid = intval($param['sid'] ?? 1);
        $nid = intval($param['nid'] ?? 1);
        if ($id < 1) return json(['code' => 1001, 'msg' => '参数错误: id 必须']);
        $where = ['vod_id' => $id, 'vod_status' => ['eq', 1]];
        $res = model('Vod')->infoData($where);
        if ($res['code'] > 1) return json($res);
        $info = $res['info'];
        $downList = mac_play_list(
            $info['vod_down_from'] ?? '', $info['vod_down_url'] ?? '',
            $info['vod_down_server'] ?? '', $info['vod_down_note'] ?? '', 'down'
        );
        $currentDown = $downList[$sid]['urls'][$nid] ?? null;
        return json(['code' => 1, 'msg' => 'ok', 'info' => [
            'vod_id'    => intval($info['vod_id']),
            'vod_name'  => $info['vod_name'] ?? '',
            'vod_pic'   => mac_url_img($info['vod_pic'] ?? ''),
            'vod_points_down' => intval($info['vod_points_down'] ?? 0),
            'vod_pwd_down' => !empty($info['vod_pwd_down']) ? 1 : 0,
            'type_id'   => intval($info['type_id'] ?? 0),
            'down_list' => $downList,
            'current'   => $currentDown,
            'sid'       => $sid,
            'nid'       => $nid,
        ]]);
    }

    /**
     * 短剧/竖屏沉浸流列表（仅返回直链可播源；积分/密码/VIP 内容不下发直链）
     * api.php/vod/get_short_feed?type_ids=1,2&offset=0&limit=10&orderby=time&seed=abc
     */
    public function get_short_feed(Request $request)
    {
        $param = $request->param();
        $offset = max(0, intval($param['offset'] ?? 0));
        $rawLimit = isset($param['limit']) ? intval($param['limit']) : 10;
        $limit = $rawLimit < 1 ? 10 : min(30, $rawLimit);

        $where = ['vod_status' => ['eq', 1]];
        if (!empty($param['type_ids'])) {
            $typeIds = array_values(array_unique(array_filter(array_map('intval', explode(',', (string)$param['type_ids'])), function ($id) {
                return $id > 0;
            })));
            if (!empty($typeIds)) {
                $where['type_id|type_id_1'] = ['in', $typeIds];
            }
        }

        $orderby = strtolower(trim((string)($param['orderby'] ?? 'time')));
        switch ($orderby) {
            case 'hits':
                $order = 'vod_hits DESC, vod_id DESC';
                break;
            case 'score':
                $order = 'vod_score DESC, vod_id DESC';
                break;
            case 'rand':
                $seed = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($param['seed'] ?? ''));
                if ($seed === '') {
                    $seed = date('YmdH');
                }
                $order = "CRC32(CONCAT(vod_id, '-', '{$seed}')) DESC, vod_id DESC";
                break;
            case 'time':
            default:
                $order = 'vod_time DESC, vod_id DESC';
                break;
        }

        $total = model('Vod')->getCountByCond($where);
        $rows = [];
        if ($total > 0) {
            $field = 'vod_id,vod_name,vod_sub,vod_pic,vod_pic_slide,vod_blurb,vod_remarks,vod_score,vod_year,vod_area,vod_class,vod_up,type_id,type_id_1,vod_points_play,vod_pwd_play,vod_play_from,vod_play_url,vod_play_server,vod_play_note';
            $list = model('Vod')->getListByCond($offset, $limit, $where, $order, $field);
            $vipTypeIds = mac_get_vip_exclusive_type_ids();

            foreach ($list as $v) {
                $playList = mac_play_list(
                    $v['vod_play_from'] ?? '',
                    $v['vod_play_url'] ?? '',
                    $v['vod_play_server'] ?? '',
                    $v['vod_play_note'] ?? '',
                    'play'
                );

                $locked = $this->isVodPlayLocked($v, $vipTypeIds);
                $totalEpisodes = 0;
                foreach ($playList as $group) {
                    $cnt = is_array($group['urls'] ?? null) ? count($group['urls']) : 0;
                    if ($cnt > $totalEpisodes) {
                        $totalEpisodes = $cnt;
                    }
                }

                $firstEpisode = null;
                if (!$locked) {
                    foreach ($playList as $group) {
                        if (!$this->isDirectPlayableGroup($group)) {
                            continue;
                        }
                        foreach (($group['urls'] ?? []) as $nid => $ep) {
                            $epUrl = trim((string)($ep['url'] ?? ''));
                            if ($this->isDirectPlayableUrl($epUrl)) {
                                $firstEpisode = [
                                    'sid'  => intval($group['sid'] ?? 0),
                                    'nid'  => intval($nid),
                                    'name' => (string)($ep['name'] ?? ''),
                                    'from' => (string)($group['from'] ?? ''),
                                    'url'  => $epUrl,
                                ];
                                break 2;
                            }
                        }
                    }
                }

                $rows[] = [
                    'vod_id'         => intval($v['vod_id']),
                    'vod_name'       => (string)($v['vod_name'] ?? ''),
                    'vod_sub'        => (string)($v['vod_sub'] ?? ''),
                    'vod_pic'        => mac_url_img($v['vod_pic'] ?? ''),
                    'vod_pic_slide'  => mac_url_img($v['vod_pic_slide'] ?? ''),
                    'vod_blurb'      => (string)($v['vod_blurb'] ?? ''),
                    'vod_remarks'    => (string)($v['vod_remarks'] ?? ''),
                    'vod_score'      => (string)($v['vod_score'] ?? ''),
                    'vod_year'       => (string)($v['vod_year'] ?? ''),
                    'vod_area'       => (string)($v['vod_area'] ?? ''),
                    'vod_class'      => (string)($v['vod_class'] ?? ''),
                    'vod_up'         => intval($v['vod_up'] ?? 0),
                    'type_id'        => intval($v['type_id'] ?? 0),
                    'total_episodes' => $totalEpisodes,
                    'locked'         => $locked ? 1 : 0,
                    'first_episode'  => $firstEpisode,
                ];
            }
        }

        return json([
            'code' => 1,
            'msg'  => '获取成功',
            'info' => [
                'offset' => $offset,
                'limit'  => $limit,
                'total'  => $total,
                'rows'   => $rows,
            ],
        ]);
    }

    /**
     * m3u8 清单代理兜底（仅接受 vod_id, sid, nid，从数据库解析源地址，严禁任意 URL 以防 SSRF）
     * api.php/vod/proxy_m3u8?vod_id=1&sid=1&nid=1
     */
    public function proxy_m3u8(Request $request)
    {
        $param = $request->param();
        $vodId = intval($param['vod_id'] ?? 0);
        $sid   = intval($param['sid'] ?? 0);
        $nid   = intval($param['nid'] ?? 0);
        if ($vodId < 1 || $sid < 1 || $nid < 1) {
            return json(['code' => 1001, 'msg' => '参数错误: vod_id/sid/nid 必须为正整数'], 400);
        }

        $where = ['vod_id' => $vodId, 'vod_status' => ['eq', 1]];
        $res = model('Vod')->infoData($where);
        if ($res['code'] > 1) {
            return json(['code' => $res['code'], 'msg' => $res['msg'] ?? '影片不存在'], 404);
        }
        $info = $res['info'];

        if ($this->isVodPlayLocked($info, mac_get_vip_exclusive_type_ids())) {
            return json(['code' => 1003, 'msg' => '无权访问该资源'], 403);
        }

        $playList = mac_play_list(
            $info['vod_play_from'] ?? '',
            $info['vod_play_url'] ?? '',
            $info['vod_play_server'] ?? '',
            $info['vod_play_note'] ?? '',
            'play'
        );

        $group = $playList[$sid] ?? null;
        if (!is_array($group) || !$this->isDirectPlayableGroup($group)) {
            return json(['code' => 1004, 'msg' => '播放源不支持直链代理'], 400);
        }

        $ep = $group['urls'][$nid] ?? null;
        $targetUrl = trim((string)($ep['url'] ?? ''));
        if ($targetUrl === '' || !$this->isM3u8HttpUrl($targetUrl)) {
            return json(['code' => 1004, 'msg' => '无效的 m3u8 播放地址'], 400);
        }

        $fetched = $this->fetchPublicM3u8($targetUrl, 3);
        if (!$fetched['ok']) {
            return json(['code' => 1005, 'msg' => $fetched['msg']], $fetched['status']);
        }

        $rewritten = $this->rewriteM3u8Playlist($fetched['body'], $fetched['final_url']);
        return response($rewritten, 200, [
            'Content-Type'  => 'application/vnd.apple.mpegurl; charset=utf-8',
            'Cache-Control' => 'no-store',
        ]);
    }

    /**
     * 判断影片播放是否受限（积分、播放密码、VIP 独占分类）
     */
    protected function isVodPlayLocked(array $row, array $vipExclusiveTypeIds)
    {
        if (intval($row['vod_points_play'] ?? 0) > 0) {
            return true;
        }
        if (trim((string)($row['vod_pwd_play'] ?? '')) !== '') {
            return true;
        }
        $vipIds = array_map('intval', $vipExclusiveTypeIds);
        $tid = intval($row['type_id'] ?? 0);
        $tid1 = intval($row['type_id_1'] ?? 0);
        if (($tid > 0 && in_array($tid, $vipIds, true)) || ($tid1 > 0 && in_array($tid1, $vipIds, true))) {
            return true;
        }
        return false;
    }

    /**
     * 判断播放组是否为直链播放器（排除 iframe/link/swf 及需要解析 ps=1 或 parse 非空的播放器）
     */
    protected function isDirectPlayableGroup(array $group)
    {
        $from = strtolower(trim((string)($group['from'] ?? '')));
        if ($from === '' || in_array($from, ['iframe', 'link', 'swf'], true)) {
            return false;
        }
        $playerInfo = is_array($group['player_info'] ?? null) ? $group['player_info'] : [];
        if (isset($playerInfo['ps']) && (string)$playerInfo['ps'] === '1') {
            return false;
        }
        if (isset($playerInfo['parse']) && trim((string)$playerInfo['parse']) !== '') {
            return false;
        }
        return true;
    }

    /**
     * 判断 URL 是否为 http(s) 直链 m3u8/mp4 或合规 YouTube 视频地址
     */
    protected function isDirectPlayableUrl($url)
    {
        if ($this->isYouTubeHttpUrl($url)) {
            return true;
        }
        $parts = parse_url((string)$url);
        if (!is_array($parts)) {
            return false;
        }
        $scheme = strtolower((string)($parts['scheme'] ?? ''));
        if (!in_array($scheme, ['http', 'https'], true) || empty($parts['host'])) {
            return false;
        }
        $path = (string)($parts['path'] ?? '');
        return (bool)preg_match('/\.(m3u8|mp4)$/i', $path);
    }

    /**
     * 校验是否为官方白名单域名下的有效 YouTube 视频链接
     */
    protected function isYouTubeHttpUrl($url)
    {
        $parts = parse_url(trim((string)$url));
        if (!is_array($parts)) {
            return false;
        }
        $scheme = strtolower((string)($parts['scheme'] ?? ''));
        if (!in_array($scheme, ['http', 'https'], true)) {
            return false;
        }
        $host = strtolower((string)($parts['host'] ?? ''));
        $allowedHosts = [
            'youtube.com',
            'www.youtube.com',
            'm.youtube.com',
            'music.youtube.com',
            'youtu.be',
            'www.youtu.be',
            'youtube-nocookie.com',
            'www.youtube-nocookie.com',
        ];
        if (!in_array($host, $allowedHosts, true)) {
            return false;
        }

        $path = trim((string)($parts['path'] ?? ''), '/');
        $segments = $path === '' ? [] : explode('/', $path);
        $vid = '';

        if ($host === 'youtu.be' || $host === 'www.youtu.be') {
            $vid = $segments[0] ?? '';
        } elseif ($path === 'watch') {
            $query = [];
            parse_str((string)($parts['query'] ?? ''), $query);
            $vid = (string)($query['v'] ?? '');
        } elseif (count($segments) >= 2 && in_array($segments[0], ['shorts', 'embed', 'live'], true)) {
            $vid = $segments[1] ?? '';
        }

        return (bool)preg_match('/^[a-zA-Z0-9_-]{11}$/', $vid);
    }

    /**
     * 判断 URL 是否为 http(s) 的 .m3u8 地址
     */
    protected function isM3u8HttpUrl($url)
    {
        $parts = parse_url((string)$url);
        if (!is_array($parts)) {
            return false;
        }
        $scheme = strtolower((string)($parts['scheme'] ?? ''));
        if (!in_array($scheme, ['http', 'https'], true) || empty($parts['host'])) {
            return false;
        }
        $path = (string)($parts['path'] ?? '');
        return (bool)preg_match('/\.m3u8$/i', $path);
    }

    /**
     * 校验 URL 目标是否为公网 IP（防 SSRF：拦截内网/回环/链路本地/保留网段）
     */
    protected function validatePublicHttpUrl($url)
    {
        $parts = parse_url((string)$url);
        if (!is_array($parts)) {
            return false;
        }
        $scheme = strtolower((string)($parts['scheme'] ?? ''));
        if (!in_array($scheme, ['http', 'https'], true)) {
            return false;
        }
        $host = trim((string)($parts['host'] ?? ''), '[]');
        if ($host === '') {
            return false;
        }

        if (filter_var($host, FILTER_VALIDATE_IP)) {
            return filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false;
        }

        $ips = [];
        $v4 = @gethostbynamel($host);
        if (is_array($v4)) {
            $ips = array_merge($ips, $v4);
        }
        if (function_exists('dns_get_record')) {
            $aaaa = @dns_get_record($host, DNS_AAAA);
            if (is_array($aaaa)) {
                foreach ($aaaa as $rec) {
                    if (!empty($rec['ipv6'])) {
                        $ips[] = $rec['ipv6'];
                    }
                }
            }
        }
        if (empty($ips)) {
            return false;
        }
        foreach ($ips as $ip) {
            if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                return false;
            }
        }
        return true;
    }

    /**
     * 安全拉取公网 m3u8（8s 超时、2MB 上限、逐跳校验重定向防 SSRF）
     */
    protected function fetchPublicM3u8($url, $maxRedirects = 3)
    {
        $currentUrl = $url;
        $maxBytes = 2 * 1024 * 1024;

        for ($hop = 0; $hop <= $maxRedirects; $hop++) {
            if (!$this->validatePublicHttpUrl($currentUrl)) {
                return ['ok' => false, 'status' => 403, 'msg' => '目标地址不允许访问'];
            }

            if (function_exists('curl_init')) {
                $ch = curl_init($currentUrl);
                $body = '';
                $tooLarge = false;
                $redirectLocation = '';

                curl_setopt($ch, CURLOPT_TIMEOUT, 8);
                curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
                curl_setopt($ch, CURLOPT_FOLLOWLOCATION, false);
                curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
                curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);
                curl_setopt($ch, CURLOPT_USERAGENT, 'MacCMS-M3U8-Proxy/1.0');
                if (defined('CURLPROTO_HTTP') && defined('CURLPROTO_HTTPS')) {
                    curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTP | CURLPROTO_HTTPS);
                }
                curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $headerLine) use (&$redirectLocation) {
                    if (stripos($headerLine, 'Location:') === 0) {
                        $redirectLocation = trim(substr($headerLine, 9));
                    }
                    return strlen($headerLine);
                });
                curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $chunk) use (&$body, &$tooLarge, $maxBytes) {
                    if (strlen($body) + strlen($chunk) > $maxBytes) {
                        $tooLarge = true;
                        return 0;
                    }
                    $body .= $chunk;
                    return strlen($chunk);
                });

                $ok = curl_exec($ch);
                $httpCode = intval(curl_getinfo($ch, CURLINFO_HTTP_CODE));
                curl_close($ch);

                if ($tooLarge) {
                    return ['ok' => false, 'status' => 502, 'msg' => '清单体积超过 2MB 上限'];
                }
                if ($httpCode >= 300 && $httpCode < 400 && $redirectLocation !== '') {
                    $currentUrl = $this->resolveAbsoluteUrl($currentUrl, $redirectLocation);
                    continue;
                }
                if (!$ok || $httpCode < 200 || $httpCode >= 300 || $body === '') {
                    return ['ok' => false, 'status' => 502, 'msg' => '拉取上游 m3u8 失败'];
                }
                return ['ok' => true, 'body' => $body, 'final_url' => $currentUrl];
            }

            $ctx = stream_context_create([
                'http' => [
                    'method'          => 'GET',
                    'timeout'         => 8,
                    'follow_location' => 0,
                    'max_redirects'   => 0,
                    'ignore_errors'   => true,
                    'header'          => "User-Agent: MacCMS-M3U8-Proxy/1.0\r\n",
                ],
            ]);
            $fp = @fopen($currentUrl, 'rb', false, $ctx);
            if (!$fp) {
                return ['ok' => false, 'status' => 502, 'msg' => '拉取上游 m3u8 失败'];
            }
            $meta = stream_get_meta_data($fp);
            $headers = is_array($meta['wrapper_data'] ?? null) ? $meta['wrapper_data'] : [];
            $httpCode = 0;
            $redirectLocation = '';
            foreach ($headers as $h) {
                if (preg_match('#^HTTP/\S+\s+(\d{3})#i', $h, $m)) {
                    $httpCode = intval($m[1]);
                } elseif (stripos($h, 'Location:') === 0) {
                    $redirectLocation = trim(substr($h, 9));
                }
            }
            if ($httpCode >= 300 && $httpCode < 400 && $redirectLocation !== '') {
                fclose($fp);
                $currentUrl = $this->resolveAbsoluteUrl($currentUrl, $redirectLocation);
                continue;
            }
            $body = stream_get_contents($fp, $maxBytes + 1);
            fclose($fp);
            if ($body === false || strlen($body) > $maxBytes) {
                return ['ok' => false, 'status' => 502, 'msg' => '清单体积超过 2MB 上限'];
            }
            if ($httpCode < 200 || $httpCode >= 300 || $body === '') {
                return ['ok' => false, 'status' => 502, 'msg' => '拉取上游 m3u8 失败'];
            }
            return ['ok' => true, 'body' => $body, 'final_url' => $currentUrl];
        }

        return ['ok' => false, 'status' => 502, 'msg' => '重定向次数过多'];
    }

    /**
     * 将 m3u8 中的相对分片/子清单/密钥 URI 重写为绝对地址（分片保持直连）
     */
    protected function rewriteM3u8Playlist($content, $baseUrl)
    {
        $lines = preg_split("/\r\n|\n|\r/", (string)$content);
        $out = [];
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '') {
                $out[] = $line;
                continue;
            }
            if ($trimmed[0] === '#') {
                $out[] = preg_replace_callback('/URI="([^"]+)"/i', function ($m) use ($baseUrl) {
                    return 'URI="' . $this->resolveAbsoluteUrl($baseUrl, $m[1]) . '"';
                }, $line);
                continue;
            }
            $out[] = $this->resolveAbsoluteUrl($baseUrl, $trimmed);
        }
        return implode("\n", $out);
    }

    /**
     * 将相对 URI 基于基准 URL 解析为绝对 URL
     */
    protected function resolveAbsoluteUrl($baseUrl, $rel)
    {
        $rel = trim((string)$rel);
        if ($rel === '' || preg_match('#^https?://#i', $rel)) {
            return $rel;
        }
        $base = parse_url((string)$baseUrl);
        if (!is_array($base) || empty($base['scheme']) || empty($base['host'])) {
            return $rel;
        }
        $scheme = $base['scheme'];
        $hostPort = $base['host'] . (isset($base['port']) ? ':' . $base['port'] : '');
        if (strpos($rel, '//') === 0) {
            return $scheme . ':' . $rel;
        }
        if ($rel[0] === '/') {
            return $scheme . '://' . $hostPort . $rel;
        }
        $basePath = (string)($base['path'] ?? '/');
        if ($rel[0] === '?') {
            return $scheme . '://' . $hostPort . $basePath . $rel;
        }
        $dir = substr($basePath, -1) === '/' ? $basePath : rtrim(str_replace('\\', '/', dirname($basePath)), '/') . '/';
        $combined = $dir . $rel;
        $parts = explode('?', $combined, 2);
        $segments = explode('/', $parts[0]);
        $resolved = [];
        foreach ($segments as $seg) {
            if ($seg === '' || $seg === '.') {
                continue;
            }
            if ($seg === '..') {
                array_pop($resolved);
            } else {
                $resolved[] = $seg;
            }
        }
        $finalPath = '/' . implode('/', $resolved);
        return $scheme . '://' . $hostPort . $finalPath . (isset($parts[1]) ? '?' . $parts[1] : '');
    }
}
