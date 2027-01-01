import type { Card, Faction } from './catalog'

export type Realm = {
  name: string
  caption: string
  story: string
  mark: string
}

// Flavor-only lore. Card and deck data, costs/conditions and ATK/DEF remain
// unchanged. The creatures in play manifest from their own illustrated cards.
export const realms: Record<Faction, Realm> = {
  moon: {
    name: 'Nguyệt Các',
    caption: 'Đảo treo · Phường dệt ánh nguyệt',
    story:
      'Đêm Đứt Tơ, mạch trăng bị xé khỏi các đảo treo và hàng trăm thuyền mất đường về. Miên cùng đoàn thợ dệt phải ráp lại bức hải đồ bằng những sợi ký ức còn sót — trước khi đêm tắt hẳn.',
    mark: 'I',
  },
  wild: {
    name: 'Lâm Cảnh',
    caption: 'Rừng thiêng · Thung lũng chuông ngọc',
    story:
      'Một trận triều khiến cả Lâm Cảnh bật rễ, đẩy những đàn thú lên các đảo mây. Hồ Ly tìm đường nối các bầy thất lạc; Lộc Vương chỉ rời đỉnh khi nghe tiếng đồng loại. Họ phải giữ được Cội Mây trước khi đất rừng trôi hết.',
    mark: 'II',
  },
  sun: {
    name: 'Thành Bình Nhật',
    caption: 'Thành đất nung · Đoàn kỵ vệ phương đông',
    story:
      'Khi hạm đội người tị nạn đến chân Thành Bình Nhật, tuyến đường biển cũng bị phong tỏa. Kha thề giữ cửa thành mở cho đến người cuối cùng; đội quân của anh dựng phòng tuyến, tìm kẽ hở và phá vây lúc bình minh.',
    mark: 'III',
  },
  gear: {
    name: 'Hải Xưởng',
    caption: 'Đô thị phao · Xưởng máy dưới triều',
    story:
      'Triều gãy làm tắt động cơ giữ Hải Xưởng nổi trên mặt nước. Thợ Máy San Hô nhặt những bộ phận từ xác máy, thử đánh thức Hải Khôi Số Chín. Cỗ máy chỉ đứng dậy khi có đủ thiết bị hỗ trợ để kéo cả đô thị qua cơn nước dữ.',
    mark: 'IV',
  },
}

const locations: Record<string, string> = {
  'moon-mien': 'Điện Khung Cửi',
  'moon-dan': 'Đài Tơ Bạc',
  'moon-tho': 'Đồi Tơ Non',
  'moon-hac': 'Cầu Giấy Đêm',
  'moon-buom': 'Vườn Đèn Tím',
  'moon-an': 'Hành Lang Bán Diện',
  'moon-suot': 'Xưởng Suốt Hồng',
  'moon-guong': 'Hồ Gương Nguyệt',
  'moon-so': 'Thư Quán Sổ Tơ',
  'moon-luoi': 'Cầu Ngân Tuyến',
  'moon-thuc': 'Đài Nguyệt Thực',
  'wild-loc': 'Đỉnh Vân Đỉnh',
  'wild-ly': 'Thung Lũng Chuông Ngọc',
  'wild-ho': 'Vách Hổ Trắng',
  'wild-gau': 'Hồ Lá Sen',
  'wild-long': 'Hốc Rễ Mộc Long',
  'wild-cong': 'Suối Lưu Ly',
  'wild-sao': 'Tán Gọi Bầy',
  'wild-cay': 'Cội Mây',
  'wild-sen': 'Đầm Sương Sen',
  'wild-gai': 'Đèo Mây Gai',
  'wild-mat': 'Hốc Mắt Rừng',
  'sun-kha': 'Lũy Rạng Đông',
  'sun-khien': 'Tháp Khiên Son',
  'sun-thuong': 'Đường Kỵ Vệ',
  'sun-ung': 'Đỉnh Ưng Lửa',
  'sun-cung': 'Sân Cung Nắng',
  'sun-bua': 'Lò Đúc Đồng',
  'sun-kiem': 'Đài Kiếm Ban Mai',
  'sun-thanh': 'Lũy Mặt Trời',
  'sun-co': 'Tháp Cờ Hiệu',
  'sun-vom': 'Hào Vòm Lửa',
  'sun-su': 'Sân Khiên Sư Tử',
  'gear-khoi': 'Ụ Số Chín',
  'gear-rua': 'Ụ Quy Đồng',
  'gear-duoi': 'Máng Phản Lực',
  'gear-tho': 'Trạm San Hô',
  'gear-cang': 'Xưởng Càng Đồng',
  'gear-den': 'Đáy Vực Đèn',
  'gear-loi': 'Buồng Tăng Áp',
  'gear-xuong': 'Xưởng Nổi',
  'gear-siet': 'Nhà Van Khớp',
  'gear-neo': 'Cầu Xoáy Neo',
  'gear-xich': 'Hầm Xích Quá Tải',
}

// Every printed card has one entry in the same narrative. Connections to
// named cards explain the mechanics without inventing additional effects.
const stories: Record<string, string> = {
  'moon-mien':
    'Miên tự nhận phần tơ đứt về mình. Khi một phép thắp lại khung cửi, nàng mới có thể hiện thân và mượn nhịp dệt đang ngân để gia lực.',
  'moon-dan':
    'Người giữ nhịp của Miên nghe được hướng triều qua dây đàn. Mỗi lần một phép được dệt trong trận, tiếng đàn cũng trở nên dữ dội hơn.',
  'moon-tho':
    'Thỏ nhỏ se chỉ non chữa vết rách trên áo những người đi biển. Vừa trở về bên đoàn, nó vá lại một phần sinh lực đã mất.',
  'moon-hac':
    'Được gấp từ mảnh bản đồ cũ, Hạc mang tên thuyền lạc về Điện Khung Cửi. Khi phép tạo được luồng trăng, nó bay ngay đến mà không cần đợi.',
  'moon-buom':
    'Ngài ngủ trong kén chứa một mảnh ký ức. Lúc cánh mở, nó trao mảnh ấy cho Miên — thêm một lá vào câu chuyện đang dệt.',
  'moon-an':
    'Ẩn Sư từng tự xóa nửa ký ức để giữ bí mật của hải đồ. Ông đi đầu ở những bến mất trăng, che đường cho đàn hạc.',
  'moon-suot':
    'Suốt được Miên truyền cho Nhạc Sư. Nút thắt hồng níu tay và giáp kẻ cản đường trong một nhịp triều, rồi tự rời.',
  'moon-guong':
    'Chiếc gương ở giữa xưởng phản chiếu mọi sợi đã nối, ngay cả sợi ẩn. Khi nó còn nguyên, toàn đoàn được ánh trăng che chở.',
  'moon-so':
    'Cuốn sổ ghi tên những thuyền mà Hạc đã tìm thấy. Mỗi trang được trả về vừa giúp tìm manh mối mới vừa hồi sức cho đoàn.',
  'moon-luoi':
    'Ẩn Sư giăng lưới tơ bạc dưới cầu giấy. Nó chỉ siết khi người truy đuổi thực sự ra tay, làm lực đòn đánh trượt đi.',
  'moon-thuc':
    'Khi mạch tơ sắp bị cắt lần nữa, Miên tự kéo màn tối qua mặt trăng. Trong đúng một nhịp, cú đánh đang tới ngừng lại.',

  'wild-loc':
    'Lộc Vương giữ lời thề không bỏ một đàn thú nào. Ngài chỉ xuống núi khi còn bạn đường, và sức của ngài lớn dần theo số bạn bên cạnh.',
  'wild-ly':
    'Hồ Ly đeo quả chuông ngọc do Công Lưu Ly mài. Nó tìm lối giữa đảo mây, dẫn những linh thú thất lạc đến Cội Mây khi nghe tiếng bạn gọi.',
  'wild-ho':
    'Hổ Vân mất bầy trong trận triều đầu. Mỗi dấu chân bạn đường trở về thành một vằn mới trên lưng nó, khiến cú vồ mạnh hơn.',
  'wild-gau':
    'Gấu giữ hồ sen cuối cùng không nhiễm mặn. Nó mang lá thuốc đến cho những bạn vừa quay lại bờ, chữa các vết thương của cuộc vượt triều.',
  'wild-long':
    'Long Mộc là rễ sống lâu đời của Cội Mây. Khi nền rừng nứt, nó cuộn mình giữ phần đất cuối để các đàn thú kịp lên cao.',
  'wild-cong':
    'Công mài chuông cho Hồ Ly, rồi dùng các mắt lông soi lối. Ánh phản chiếu của bộ đuôi luôn chiếu cho bạn đồng hành, không phải bản thân.',
  'wild-sao':
    'Tín hiệu từ khe đá được Hồ Ly đưa đến sáo của bầy. Một khúc ngắn khiến mọi linh thú cùng lao lên trước khi tiếng vang tắt.',
  'wild-cay':
    'Long Mộc giữ lấy gốc Cội Mây còn Hồ Ly dẫn đoàn qua các cành. Sự che chở của cội giúp tất cả đứng vững trong cuộc di cư.',
  'wild-sen':
    'Gấu gieo hạt sen quanh đường địch tiến. Khi cánh nở giữa sương, kẻ bị chói mắt phải đổi tư thế trước khi tìm được hướng.',
  'wild-gai':
    'Rễ gai nhận ra những kẻ lạ vừa vượt khe mây. Nó kéo kẻ gọi đặc biệt đang công cúi xuống, cho đàn thú thời gian tập hợp lại.',
  'wild-mat':
    'Công để một mắt lông lại tại bìa rừng. Khi đường về bị đánh trực diện mà không còn ai canh giữ, dấu mắt chặn đòn và gửi sức sống trở lại.',

  'sun-kha':
    'Kha từng đứng ngoài cổng khi nước lên. Anh quyết không đóng cửa trước người cuối cùng; chỉ khi một vệ binh đứng thủ, anh mới dẫn đội phản công.',
  'sun-khien':
    'Vệ Binh Khiên Son chặn lối hẹp, tạo chỗ an toàn cho Kha chỉ huy và Kỵ Thương xoay đội hình. Khiên mang vệt đỏ của bình minh chưa tới.',
  'sun-thuong':
    'Kỵ Thương không lao đi một mình. Khi Khiên Son giữ hàng, khoảng hở ấy là đường chạy giúp cú đâm đạt lực lớn nhất.',
  'sun-ung':
    'Ưng Lửa mang tín hiệu từ tường thành đến hạm đội tị nạn. Nếu quân giữ cửa bị áp đảo, nó bay đến ngay như viện binh.',
  'sun-cung':
    'Người ngắm cờ và mặt nước để đo hướng tên. Khi đứng đúng Cột Triều, luồng gió bình minh nâng cả thế công lẫn thế thủ của nàng.',
  'sun-bua':
    'Lão Tướng là người dựng chính cổng thành năm xưa. Ông giữ búa đồng ở hàng đầu để những người chạy nạn còn có một lối đi.',
  'sun-kiem':
    'Kiếm Ban Mai được nung từ than trong lò của Lão Tướng. Kha trao nó cho người phá vây; ngọn lửa chỉ tồn tại đủ cho một lượt xung phong.',
  'sun-thanh':
    'Những viên gạch của thành chứa đồng của Lão Tướng. Khi lũy còn sáng, mọi vệ binh đều có đường lui và vị trí phóng quân.',
  'sun-co':
    'Ưng Lửa mang Cờ Hiệu đến tháp gác, chỉ chỗ đặt chướng ngại. Một tín hiệu đỏ mở đường phá một vật cản hàng sau.',
  'sun-vom':
    'Kha cho giữ Vòm Lửa trên lối dân qua cổng. Khi đòn đánh xuyên qua lớp quân, mái vòm đốt đường đòn và đưa người bị thương về sau.',
  'sun-su':
    'Khiên Sư Tử được trao cho người bị chọn làm mục tiêu. Tiếng gầm trong vành đồng nâng cả lực đánh trả lẫn sức chịu đòn trong nhịp ấy.',

  'gear-khoi':
    'Mẫu Số Chín là máy kéo nổi cuối cùng còn nguyên. Thợ Máy San Hô chỉ đánh thức được nó khi có thiết bị trên tuyến sau; thêm thiết bị là thêm áp lực cho đòn kéo.',
  'gear-rua':
    'Quy Máy chở các linh kiện nhỏ trên mai, dựng một ụ sửa di động. Mỗi thiết bị hỗ trợ đang làm việc lại gia cố thêm lớp mai.',
  'gear-duoi':
    'Đuối được ghép từ hai mẩu động cơ cứu khỏi đáy vịnh. Khi khu đã dùng có đủ hai phần phế liệu, máy đuối tự phóng ra từ ụ.',
  'gear-tho':
    'Người thợ nghe được nhịp của máy Số Chín từ một con ốc. Mỗi lần đến ụ mới, anh tìm thêm một linh kiện có tên trong sổ.',
  'gear-cang':
    'Càng Kẹp Đồng từng dùng để kéo dầm xưởng khỏi nước. Khi các máy phụ cùng chạy, lực siết của nó tăng như lúc nâng cả nền đô thị.',
  'gear-den':
    'Máy Soi Đáy được cử đi trước, một mình tránh kéo theo rác máy. Không có cỗ máy khác cạnh bên, nó được ưu tiên toàn bộ điện.',
  'gear-loi':
    'Lõi do Thợ Máy nạp để khởi động lại Số Chín. Van mở hết công suất một nhịp rồi khóa, dồn lực cho đúng một cỗ máy.',
  'gear-xuong':
    'Quy Máy đưa phụ tùng tới Xưởng Nổi. Chừng nào xưởng còn khô ráo và hoạt động, mọi máy trên tuyến đều được sửa vỏ và thay truyền động.',
  'gear-siet':
    'Thợ Máy gia công bộ khớp từ kim loại cứu dưới đáy. Một máy được siết lại giữ gia cố đến khi rời tuyến, không phải chỉ trong một lần chạy.',
  'gear-neo':
    'Trước khi đoàn được kéo qua dòng xiết, Càng Kẹp căng neo ngầm. Khi kẻ tiến công lao tới, xoáy xích hãm cú đánh đúng một lần.',
  'gear-xich':
    'Xích khóa trên ống tải quá áp. Một máy lạ vừa kích hoạt đặc biệt sẽ bị kéo sụt áp lực và giữ vết hư đó tới khi rời sân.',
}

export type Chapter = { title: string; text: string; cards: string[] }
export const chronicles: Record<Faction, { title: string; premise: string; chapters: Chapter[] }> = {
  moon: {
    title: 'Đêm Đứt Tơ',
    premise: 'Tìm lại các thuyền mất đường về bằng cách dệt trăng từ ký ức.',
    chapters: [
      {
        title: '01 · Trăng mất khỏi hải đồ',
        text: 'Khi hải đồ đứt, Ẩn Sư ra bến tìm đường. Hạc Giấy mang tên thuyền lạc, Ngài giữ manh mối, Thỏ vá những vết thương trên đoàn.',
        cards: ['moon-an', 'moon-hac', 'moon-buom', 'moon-tho'],
      },
      {
        title: '02 · Khung cửi thức giấc',
        text: 'Sổ Tơ gọi tên những người thất lạc; Gương Nguyệt nối các sợi. Một phép đã chạy là tín hiệu để Miên đến, còn Nhạc Sư giữ nhịp dệt.',
        cards: ['moon-so', 'moon-guong', 'moon-mien', 'moon-dan'],
      },
      {
        title: '03 · Một nhịp tối cứu cả vịnh',
        text: 'Suốt Hồng níu lại người truy đuổi, Lưới Ngân Tuyến đón đòn hiểm. Nếu khung cửi sắp bị phá, Miên kéo Nguyệt Thực để cứu nhịp cuối.',
        cards: ['moon-suot', 'moon-luoi', 'moon-thuc'],
      },
    ],
  },
  wild: {
    title: 'Cuộc Di Cư Rừng Mây',
    premise: 'Tập hợp những bầy thú lạc và giữ Cội Mây khỏi trôi theo triều.',
    chapters: [
      {
        title: '01 · Rừng rời đất',
        text: 'Long Mộc giữ rễ Cội Mây; Gấu Lá Sen chống nhiễm mặn. Hồ Ly Chuông Ngọc đi tìm các bầy còn mắc kẹt giữa đảo mây.',
        cards: ['wild-long', 'wild-cay', 'wild-gau', 'wild-ly'],
      },
      {
        title: '02 · Tiếng gọi của đàn',
        text: 'Công Lưu Ly rọi đường, Hổ Vân tìm lại bạn đường. Sáo Gọi Bầy gom đàn, đủ để Lộc Vương xuống núi dẫn mọi người về.',
        cards: ['wild-cong', 'wild-ho', 'wild-sao', 'wild-loc'],
      },
      {
        title: '03 · Cánh rừng giữ lời hẹn',
        text: 'Gấu gieo Sen Mở Sương, rễ non giăng Vòng Mây Gai. Công để Mắt Rừng lại làm trạm canh cuối cùng.',
        cards: ['wild-sen', 'wild-gai', 'wild-mat'],
      },
    ],
  },
  sun: {
    title: 'Cửa Thành Chưa Khép',
    premise: 'Giữ lối thoát cho đoàn thuyền tị nạn, phá vây trong ánh bình minh.',
    chapters: [
      {
        title: '01 · Đón đoàn thuyền cuối',
        text: 'Lão Tướng dùng búa giữ Lũy Mặt Trời; Vệ Binh Khiên Son dựng hàng. Ưng Lửa báo vị trí những thuyền còn ở ngoài.',
        cards: ['sun-bua', 'sun-thanh', 'sun-khien', 'sun-ung'],
      },
      {
        title: '02 · Kha bước ra dưới lá cờ',
        text: 'Khi khiên đã giữ đường, Kha dẫn Kỵ Thương phản công. Cung Thủ Nắng tìm luồng gió ở Cột Triều; Kiếm Ban Mai dồn sức cho đòn chủ lực.',
        cards: ['sun-kha', 'sun-thuong', 'sun-cung', 'sun-kiem'],
      },
      {
        title: '03 · Giải vây trước khi trời sáng',
        text: 'Cờ Hiệu phá vật cản, Vòm Lửa che lối dân. Khiên Sư Tử giữ người đang bị truy kích, để cánh cổng còn mở tới bình minh.',
        cards: ['sun-co', 'sun-vom', 'sun-su'],
      },
    ],
  },
  gear: {
    title: 'Khởi Động Mẫu Số Chín',
    premise: 'Cứu một đô thị nổi bằng cách ráp lại mạng máy đã chìm.',
    chapters: [
      {
        title: '01 · Dưới vệt triều gãy',
        text: 'Máy Soi Đáy trinh sát đơn độc, Đuối lấy động cơ cũ. Quy Máy chở phụ tùng về Thợ Máy San Hô để tìm cách cứu xưởng.',
        cards: ['gear-den', 'gear-duoi', 'gear-rua', 'gear-tho'],
      },
      {
        title: '02 · Dựng lại đường truyền động',
        text: 'Xưởng Nổi hoạt động, Càng Kẹp Đồng kéo cấu kiện. Lõi Tăng Áp thử bơm một nhịp; Siết Khớp sửa những mắt nối hỏng.',
        cards: ['gear-xuong', 'gear-cang', 'gear-loi', 'gear-siet'],
      },
      {
        title: '03 · Kéo Hải Xưởng qua dòng dữ',
        text: 'Các thiết bị đã sẵn sàng đánh thức Hải Khôi Số Chín. Xoáy Neo ngăn đòn tiến sát và Xích Quá Tải chặn máy lạ, giữ cả đô thị không chìm.',
        cards: ['gear-khoi', 'gear-neo', 'gear-xich'],
      },
    ],
  },
}

export function cardOrigin(card: Card) {
  return {
    ...realms[card.faction],
    location: locations[card.id] ?? realms[card.faction].name,
    lore: stories[card.id] ?? card.flavor,
  }
}
