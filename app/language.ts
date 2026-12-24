'use client'

import { useSyncExternalStore } from 'react'

export const languages = {
  en:'English', fr:'Français', es:'Español', ja:'日本語', ko:'한국어',
  de:'Deutsch', 'zh-CN':'简体中文', 'pt-BR':'Português (Brasil)',
}
export type Language = keyof typeof languages
export const languageCodes = Object.keys(languages) as Language[]
const key = 'esquisse.profile.language'

function currentLanguage(): Language {
  try {
    const value = localStorage.getItem(key)
    if (value && Object.hasOwn(languages,value)) return value as Language
  } catch { /* Storage may be disabled. */ }
  return 'en'
}
function subscribe(sync:()=>void) {
  window.addEventListener('esquisse-language',sync)
  window.addEventListener('storage',sync)
  return ()=>{
    window.removeEventListener('esquisse-language',sync)
    window.removeEventListener('storage',sync)
  }
}
export function useLanguage() {
  return useSyncExternalStore(subscribe,currentLanguage,():'en'=>'en')
}

export function saveLanguage(language:Language) {
  try {
    localStorage.setItem(key,language)
    window.dispatchEvent(new Event('esquisse-language'))
    return true
  } catch {return false}
}

// Keep translations independent of the order in which the menu displays languages.
const column = {en:-1,fr:0,es:1,ja:2,ko:3,de:4,'zh-CN':5,'pt-BR':6}
type Translations = [fr:string,es:string,ja:string,ko:string,de:string,zhCN:string,ptBR:string]
const labels = {
  Home:['Accueil','Inicio','ホーム','홈','Start','首页','Início'],
  'Know the price':['Le prix,','Conoce el precio','つくる前に','만들기 전에','Erst den Preis sehen.','先看价格，','Veja o preço'],
  'before you create.':['avant de créer.','antes de crear.','料金を確認。','가격을 확인하세요.','Dann gestalten.','再开始创作。','antes de criar.'],
  'See the model cost and studio fee before you generate.':['Consulte le coût du modèle et les frais du studio avant de lancer la génération.','Consulta el coste del modelo y la tarifa del estudio antes de generar.','生成前にモデルの料金とスタジオの手数料を確認できます。','생성하기 전에 모델 비용과 스튜디오 수수료를 확인하세요.','Prüfe Modellkosten und Studiogebühr vor der Generierung.','生成前即可查看模型费用和工作室服务费。','Confira o custo do modelo e a taxa do estúdio antes de gerar.'],
  'Open Studio':['Ouvrir le studio','Abrir el estudio','スタジオを開く','스튜디오 열기','Studio öffnen','打开工作室','Abrir estúdio'],
  'Explore the studios':['Découvrir les studios','Explora los estudios','スタジオを探す','스튜디오 둘러보기','Studios entdecken','探索工作室','Explore os estúdios'],
  'Compare models':['Comparer les modèles','Comparar modelos','モデルを比較','모델 비교','Modelle vergleichen','对比模型','Comparar modelos'],
  'Create an image':['Créer une image','Crear una imagen','画像を作成','이미지 만들기','Bild erstellen','创建图像','Criar uma imagem'],
  'Explore shots':['Explorer les plans','Explorar tomas','ショットを見る','장면 둘러보기','Szenen entdecken','浏览镜头','Explorar cenas'],
  'Listen to loops':['Écouter les boucles','Escuchar bucles','ループを聴く','루프 듣기','Loops anhören','试听循环音频','Ouvir loops'],
  'Sample quote':['Exemple de devis','Presupuesto de ejemplo','見積もり例','예상 견적','Beispielrechnung','报价示例','Exemplo de orçamento'],
  '1 image':['1 image','1 imagen','画像1枚','이미지 1장','1 Bild','1 张图像','1 imagem'],
  'Estimated provider cost':['Coût estimé du fournisseur','Coste estimado del proveedor','プロバイダー料金の見積もり','예상 공급자 비용','Geschätzte Anbieterkosten','预估供应商费用','Custo estimado do provedor'],
  'Simulated studio fee':['Frais du studio simulés','Tarifa simulada del estudio','スタジオ手数料（試算）','스튜디오 수수료 예시','Simulierte Studiogebühr','模拟工作室服务费','Taxa simulada do estúdio'],
  'Estimated total before tax':['Total estimé hors taxes','Total estimado sin impuestos','税抜き見積額','예상 합계(세전)','Geschätzte Summe vor Steuern','预估税前总额','Total estimado antes dos impostos'],
  'Esquisse collects {amount} in this prototype.':['Dans ce prototype, Esquisse prélève {amount}.','En este prototipo, Esquisse cobra {amount}.','この試作版での Esquisse の手数料は {amount} です。','이 프로토타입에서 Esquisse가 받는 금액은 {amount}입니다.','Esquisse erhält in diesem Prototyp {amount}.','在此原型中，Esquisse 收取 {amount}。','Neste protótipo, a Esquisse recebe {amount}.'],
  Image:['Image','Imagen','画像','이미지','Bild','图像','Imagem'],
  Video:['Vidéo','Vídeo','動画','동영상','Video','视频','Vídeo'],
  Audio:['Audio','Audio','音声','오디오','Audio','音频','Áudio'],
  Models:['Modèles','Modelos','モデル','모델','Modelle','模型','Modelos'],
  MCP:['MCP','MCP','MCP','MCP','MCP','MCP','MCP'],
  API:['API','API','API','API','API','API','API'],
  Agentic:['Agents','Agentes','エージェント','에이전트','Agenten','智能体','Agentes'],
  Studios:['Studios','Estudios','スタジオ','스튜디오','Studios','工作室','Estúdios'],
  Pricing:['Tarifs','Precios','料金','요금','Preise','价格','Preços'],
  Community:['Communauté','Comunidad','コミュニティ','커뮤니티','Community','社区','Comunidade'],
  More:['Plus','Más','その他','더 보기','Mehr','更多','Mais'],
  Less:['Moins','Menos','閉じる','접기','Weniger','收起','Menos'],
  Search:['Rechercher','Buscar','検索','검색','Suchen','搜索','Pesquisar'],
  'Top up':['Recharger','Recargar','チャージ','충전','Aufladen','充值','Recarregar'],
  'My renders':['Mes créations','Mis creaciones','マイ作品','내 작업','Meine Werke','我的作品','Minhas criações'],
  Account:['Compte','Cuenta','アカウント','계정','Konto','账户','Conta'],
  'Account menu':['Menu du compte','Menú de cuenta','アカウントメニュー','계정 메뉴','Kontomenü','账户菜单','Menu da conta'],
  Guest:['Invité','Invitado','ゲスト','게스트','Gast','访客','Visitante'],
  'Sign in':['Se connecter','Iniciar sesión','ログイン','로그인','Anmelden','登录','Entrar'],
  'Sign out':['Se déconnecter','Cerrar sesión','ログアウト','로그아웃','Abmelden','退出登录','Sair'],
  Balance:['Solde','Saldo','残高','잔액','Guthaben','余额','Saldo'],
  'Display currency':['Devise d’affichage','Moneda de visualización','表示通貨','표시 통화','Anzeigewährung','显示货币','Moeda de exibição'],
  Currency:['Devise','Moneda','通貨','통화','Währung','货币','Moeda'],
  'US dollar':['Dollar US','Dólar estadounidense','米ドル','미국 달러','US-Dollar','美元','Dólar americano'],
  'Top up balance':['Recharger le solde','Recargar saldo','残高を追加','잔액 충전','Guthaben aufladen','充值','Adicionar saldo'],
  'View profile':['Voir le profil','Ver perfil','プロフィールを見る','프로필 보기','Profil ansehen','查看个人资料','Ver perfil'],
  'API keys':['Clés API','Claves API','API キー','API 키','API-Schlüssel','API 密钥','Chaves de API'],
  'Manage Account':['Gérer le compte','Gestionar cuenta','アカウント管理','계정 관리','Konto verwalten','管理账户','Gerenciar conta'],
  'Help Center':['Centre d’aide','Centro de ayuda','ヘルプセンター','고객 센터','Hilfezentrum','帮助中心','Central de ajuda'],
  Documentation:['Documentation','Documentación','ドキュメント','문서','Dokumentation','文档','Documentação'],
  Status:['Statut','Estado','稼働状況','상태','Status','状态','Status'],
  Enterprise:['Entreprise','Empresas','法人向け','기업용','Unternehmen','企业','Empresas'],
  'Earn with Esquisse':['Gagner avec Esquisse','Gana con Esquisse','Esquisse で収益を得る','Esquisse로 수익 창출','Mit Esquisse verdienen','通过 Esquisse 获得收益','Ganhe com a Esquisse'],
  'Affiliate program':['Programme d’affiliation','Programa de afiliados','アフィリエイトプログラム','제휴 프로그램','Partnerprogramm','推广计划','Programa de afiliados'],
  'Join Community':['Rejoindre la communauté','Unirse a la comunidad','コミュニティに参加','커뮤니티 참여','Community beitreten','加入社区','Entrar na comunidade'],
  Language:['Langue','Idioma','言語','언어','Sprache','语言','Idioma'],
  'Application language':['Langue de l’application','Idioma de la aplicación','アプリの言語','앱 언어','App-Sprache','应用语言','Idioma do aplicativo'],
  'Customize interface':['Modifier l’interface','Personalizar interfaz','表示をカスタマイズ','화면 설정','Oberfläche anpassen','自定义界面','Personalizar interface'],
  Close:['Fermer','Cerrar','閉じる','닫기','Schließen','关闭','Fechar'],
  'Accent color':['Couleur d’accent','Color de acento','アクセントカラー','강조 색상','Akzentfarbe','强调色','Cor de destaque'],
  Violet:['Violet','Violeta','紫','보라','Violett','紫色','Violeta'],
  Mint:['Menthe','Menta','ミント','민트','Minze','薄荷绿','Menta'],
  Ice:['Glacier','Glaciar','アイス','아이스','Eis','冰蓝','Gelo'],
  'Move panel':['Changer de côté','Mover panel','パネルを移動','패널 이동','Seite wechseln','移动面板','Mover painel'],
  'Minimize panel':['Réduire le panneau','Minimizar panel','最小化','패널 최소화','Minimieren','最小化','Minimizar painel'],
  'Expand panel':['Développer le panneau','Ampliar panel','展開','패널 확장','Ausklappen','展开','Expandir painel'],
  'Changes apply across the site in this browser.':['Tes choix s’appliquent à tout le site dans ce navigateur.','Los cambios se aplican a todo el sitio en este navegador.','このブラウザでサイト全体に反映されます。','이 브라우저에서 사이트 전체에 적용됩니다.','Änderungen gelten in diesem Browser für die ganze Website.','在此浏览器中应用于整个网站。','As mudanças valem para todo o site neste navegador.'],
  Presets:['Styles','Estilos','プリセット','프리셋','Stile','预设','Estilos'],
  Navigation:['Navigation','Navegación','ナビゲーション','탐색','Navigation','导航','Navegação'],
  'Top bar':['En haut','Superior','上部','상단','Oben','顶部','Superior'],
  Dock:['Flottante','Flotante','ドック','독','Dock','浮动','Flutuante'],
  Sidebar:['Latérale','Lateral','サイド','사이드바','Seitlich','侧栏','Lateral'],
  Typography:['Typographie','Tipografía','書体','서체','Schrift','字体','Tipografia'],
  System:['Système','Sistema','システム','시스템','System','系统','Sistema'],
  Serif:['Sérif','Serif','明朝','명조','Serifen','衬线','Serifa'],
  Density:['Densité','Densidad','密度','밀도','Dichte','密度','Densidade'],
  Compact:['Compacte','Compacta','コンパクト','좁게','Kompakt','紧凑','Compacta'],
  Standard:['Standard','Estándar','標準','기본','Standard','标准','Padrão'],
  Spacious:['Aérée','Amplia','ゆったり','넓게','Luftig','宽松','Ampla'],
  Corners:['Angles','Esquinas','角','모서리','Ecken','边角','Cantos'],
  'See more':['Voir plus','Ver más','もっと見る','더 보기','Mehr anzeigen','查看更多','Ver mais'],
  'Live preview':['Aperçu en direct','Vista previa en vivo','ライブプレビュー','실시간 미리보기','Live-Vorschau','实时预览','Prévia ao vivo'],
  Desktop:['Ordinateur','Escritorio','デスクトップ','데스크톱','Desktop','桌面','Computador'],
  Mobile:['Mobile','Móvil','モバイル','모바일','Mobil','手机','Celular'],
  'Custom color':['Couleur personnalisée','Color personalizado','カスタムカラー','사용자 색상','Eigene Farbe','自定义颜色','Cor personalizada'],
  'Maximum width':['Largeur maximale','Ancho máximo','最大幅','최대 너비','Maximale Breite','最大宽度','Largura máxima'],
  'Corner radius':['Rayon des angles','Radio de esquina','角の半径','모서리 반경','Eckenradius','圆角半径','Raio dos cantos'],
  Auto:['Auto','Auto','自動','자동','Auto','自动','Auto'],
  'My styles':['Mes styles','Mis estilos','マイスタイル','내 스타일','Meine Stile','我的样式','Meus estilos'],
  'Style name':['Nom du style','Nombre del estilo','スタイル名','스타일 이름','Stilname','样式名称','Nome do estilo'],
  Save:['Enregistrer','Guardar','保存','저장','Speichern','保存','Salvar'],
  'Saved in this browser':['Enregistré dans ce navigateur','Guardado en este navegador','このブラウザに保存済み','이 브라우저에 저장됨','Im Browser gespeichert','已保存到此浏览器','Salvo neste navegador'],
  'Style saved':['Style enregistré','Estilo guardado','保存しました','스타일 저장됨','Stil gespeichert','样式已保存','Estilo salvo'],
  'Style removed':['Style supprimé','Estilo eliminado','削除しました','스타일 삭제됨','Stil gelöscht','样式已删除','Estilo removido'],
  'Styles changed in another tab':['Styles modifiés dans un autre onglet','Estilos modificados en otra pestaña','別のタブで変更されました','다른 탭에서 변경됨','Stile in anderem Tab geändert','其他标签页已更改样式','Estilos alterados em outra aba'],
  Rename:['Renommer','Renombrar','名前を変更','이름 변경','Umbenennen','重命名','Renomear'],
  Replace:['Remplacer','Reemplazar','置き換える','교체','Ersetzen','替换','Substituir'],
  'Replace with current settings':['Remplacer par les réglages actuels','Reemplazar con los ajustes actuales','現在の設定で上書き','현재 설정으로 교체','Durch aktuelle Einstellungen ersetzen','替换为当前设置','Substituir pelas configurações atuais'],
  Cancel:['Annuler','Cancelar','キャンセル','취소','Abbrechen','取消','Cancelar'],
  Reset:['Réinitialiser','Restablecer','リセット','초기화','Zurücksetzen','重置','Redefinir'],
  Structure:['Structure','Estructura','構成','구조','Struktur','结构','Estrutura'],
  Colors:['Couleurs','Colores','カラー','색상','Farben','颜色','Cores'],
  Layout:['Disposition','Distribución','配置','배치','Anordnung','布局','Disposição'],
  Details:['Détails','Detalles','詳細','세부 정보','Details','细节','Detalhes'],
  Custom:['Personnalisé','Personalizado','カスタム','사용자 설정','Benutzerdefiniert','自定义','Personalizado'],
  'Expand preview':['Agrandir l’aperçu','Ampliar vista','プレビューを拡大','미리보기 확대','Vorschau vergrößern','放大预览','Ampliar prévia'],
  'Exit preview':['Réduire l’aperçu','Reducir vista','プレビューを縮小','미리보기 축소','Vorschau verkleinern','缩小预览','Reduzir prévia'],
  'Remove style':['Supprimer le style','Eliminar estilo','スタイルを削除','스타일 삭제','Stil löschen','删除样式','Remover estilo'],
  'Name already used':['Nom déjà utilisé','Nombre ya utilizado','使用中の名前です','이미 사용 중인 이름','Name bereits vergeben','名称已被使用','Nome já utilizado'],
  Sharp:['Droits','Rectas','直角','직각','Eckig','直角','Retos'],
  Rounded:['Arrondis','Redondas','丸み','둥글게','Rund','圆角','Redondos'],
  'Undo changes':['Annuler les changements','Deshacer cambios','変更を取り消す','변경 취소','Rückgängig','撤销更改','Desfazer alterações'],
  Rose:['Rose','Rosa','ローズ','로즈','Rosa','玫瑰色','Rosa'],
  Amber:['Ambre','Ámbar','アンバー','호박색','Bernstein','琥珀色','Âmbar'],
  Background:['Fond','Fondo','背景','배경','Hintergrund','背景','Fundo'],
  Graphite:['Graphite','Grafito','グラファイト','흑연','Graphit','石墨色','Grafite'],
  Black:['Noir','Negro','黒','검정','Schwarz','黑色','Preto'],
  Slate:['Ardoise','Pizarra','スレート','슬레이트','Schiefer','岩灰色','Ardósia'],
  'Page layout':['Présentation','Diseño de página','レイアウト','레이아웃','Seitenlayout','页面布局','Layout da página'],
  Studio:['Studio','Estudio','スタジオ','스튜디오','Studio','工作室','Estúdio'],
  Focused:['Centrée','Centrado','集中','집중','Fokus','专注','Foco'],
  'Restore default appearance':['Rétablir le style d’origine','Restaurar aspecto predeterminado','初期設定に戻す','기본 설정 복원','Standarddesign wiederherstellen','恢复默认外观','Restaurar aparência padrão'],
  'Could not save your settings.':['Impossible d’enregistrer tes préférences.','No se pudieron guardar los ajustes.','設定を保存できませんでした。','설정을 저장하지 못했습니다.','Einstellungen konnten nicht gespeichert werden.','无法保存设置。','Não foi possível salvar as preferências.'],
  'Could not sign out. Please try again.':['Déconnexion impossible. Réessaie.','No se pudo cerrar la sesión. Inténtalo de nuevo.','ログアウトできませんでした。もう一度お試しください。','로그아웃하지 못했습니다. 다시 시도하세요.','Abmeldung fehlgeschlagen. Bitte erneut versuchen.','无法退出，请重试。','Não foi possível sair. Tente novamente.'],
} satisfies Record<string,Translations>

export function translator(language:Language) {
  const index = column[language]
  return (key:keyof typeof labels)=>labels[key][index] ?? key
}

export function translateLabel(language:Language,key:string){
  return language==='en'?key:Object.hasOwn(labels,key)?labels[key as keyof typeof labels].at(column[language]):undefined
}
