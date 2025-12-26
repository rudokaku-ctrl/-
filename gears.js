// ギアデータベース
const GEAR_DATA = [
    { id: 'guard_stance', type: 2, name: '🛡️ 守りの姿勢', desc: '後ろチャージで防御。青いエリアで発動！' },
    { id: 'mirage', type: 2, name: '👯 分身', desc: '1回転で設置(5秒)。タップで3回まで位置交換可能' },
    { id: 'stealth', type: 2, name: '🥷 ステルス', desc: '2秒待機で透明化。発射・接触・5秒経過で解除' },
    { id: 'sniper_scope', type: 1, name: '🔭 スコープ', desc: 'レーザーサイト表示。敵のチャージを可視化' },
    { id: 'ghost_body', type: 1, name: '👻 透過ボディ', desc: 'HP90%以上の時、1回だけダメージ無効' },
    { id: 'vampire', type: 1, name: '🧛 ヴァンパイア', desc: '攻撃ヒット時、与えたダメージの10%を回復' },
    { id: 'heavy_metal', type: 1, name: '🪨 ヘビィメタル', desc: '質量2倍、超吹き飛ばし。移動速度低下' },
    { id: 'spike_armor', type: 1, name: '🌵 棘の鎧', desc: '体当たりされた時、相手に反射ダメージ' },
    { id: 'charge', type: 1, name: '⚡ チャージ', desc: 'チャージ速度2倍' },
    { id: 'sore_loser', type: 1, name: '🛡️ 負け嫌い', desc: 'HP1/4で被ダメ半減' },
    { id: 'tantrum', type: 1, name: '💢 癇癪', desc: '被弾時50%で攻撃UP' },
    { id: 'counter', type: 1, name: '⚔️ カウンター', desc: '被弾後即チャージ' },
    { id: 'wall_bounce', type: 2, name: '🧱 壁反射', desc: '壁ヒットで1回加速' },
    { id: 'curve', type: 2, name: '↩️ 曲線', desc: '回転でカーブ移動' },
    { id: 'brake', type: 2, name: '⚡ 反発', desc: '逆方向に打つと高速反転' },
    { id: 'fireball', type: 2, name: '☄️ 火球', desc: '2回転で身体に火を灯す' },
    { id: 'tornado', type: 3, name: '🌪️ 竜巻', desc: '最大チャージで竜巻ショット！' },
    { id: 'black_hole', type: 3, name: '⚫ ブラックホール', desc: '相手を吸い込む重力弾' },
    { id: 'thunderbolt', type: 3, name: '⚡ サンダーボルト', desc: '自分中心に広範囲落雷（必中・自分硬直）' }
];

// ギアIDで該当ギアデータを取得
function getGearData(id) {
    return GEAR_DATA.find(g => g.id === id);
}

// ギアタイプから全ギアデータを取得
function getGearsByType(type) {
    return GEAR_DATA.filter(g => g.type === type);
}

// ギア名からIDを検索
function getGearIdByName(name) {
    const gear = GEAR_DATA.find(g => g.name === name);
    return gear ? gear.id : null;
}
