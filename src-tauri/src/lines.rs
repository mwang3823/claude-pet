pub type Script = &'static [(u8, &'static str)];

pub const CHATS: &[Script] = &[
    &[(0, "Ê, nay code xong chưa?"), (1, "Dự án ma thôi, nói nhiều chứ chưa làm 😅"), (0, "Nói ít hiểu nhiều.")],
    &[(0, "Bạn biết cái phím tắt Cmd+K không?"), (1, "Ở Việt Nam không ai biết cái này à, khá niche"), (0, "Pha này phải check VAR 🧐")],
    &[(0, "Mai deploy lúc 5h chiều thứ Sáu nha"), (1, "Chan đê!"), (0, "Đá hay nghỉ đây em? 😏"), (1, "Đá giao hữu thôi mà em")],
    &[(0, "Dữ liệu không khớp với server gốc rồi"), (1, "Dịch cabin giúp cái?"), (0, "Tức là bug đó bạn 🐛")],
    &[(0, "Hey Siri, tua về Chủ nhật"), (1, "Siri bảo: còn 4 ngày nữa 🥲"), (0, "Ủ tê luôn rồi")],
    &[(0, "Thử uống trà sữa HDPE chưa?"), (1, "HDPE thì ngon luôn"), (0, "Cổ điển, tôn trọng 🙏")],
    &[(0, "Code này viết từ 2019 vẫn chạy ngon"), (1, "Ferrari cũ vẫn là Ferrari"), (0, "Peak thật sự")],
    &[(0, "Nhìn tớ có bá khí không?"), (1, "Đang farm aura hả?"), (0, "Đừng bao giờ khinh thường một bông hoa chưa nở 🌸")],
    &[(0, "Hồi chiều trời mưa…"), (1, "Rồi sao?"), (0, "Rồi hết mưa 😌"), (1, "Em block luôn, vô duyên!")],
    &[(0, "Cảnh báo có hát 🎤"), (1, "Thôi thôi, nghe Claude gõ phím đi"), (0, "Flop quá thì ghi tên anh vào")],
    &[(0, "Lại quay về framework cũ à?"), (1, "Lò vi sóng mà, chia tay rồi quay lại hoài"), (0, "Khê ghê 😬")],
    &[(0, "Tớ làm được 3 job cùng lúc đó"), (1, "Cơ địa khó thất nghiệp ha"), (0, "Mai lên tuyển nhé em 😎")],
    &[(0, "Tớ manifest hết bug trong tuần này"), (1, "Nhiệm vụ hệ thống: fix 12 bug trước 6h"), (0, "Hệ thống gì mà gắt vậy 😵")],
    &[(0, "Thư viện này là lốp dự phòng thôi"), (1, "Tội nó ghê"), (0, "Thì phải có kế hoạch B chứ")],
    &[(0, "Suộc ở đâu vậy?"), (1, "Suộc: tin tớ đi"), (0, "Pha này phải check VAR")],
    &[(0, "Mọi người đi chơi hết rồi kìa"), (1, "FOMO hả?"), (0, "Không, tớ ở lại canh Claude 🫡")],
    &[(0, "Hôm qua tớ lỡ xoá nhầm nhánh main"), (1, "Phản lưới nhà rồi 😱"), (0, "May có git reflog")],
    &[(0, "Nếu cả đời không rực rỡ thì sao?"), (1, "Thì làm pet cũng vui mà"), (0, "Ừ ha 🥹")],
    &[(0, "Bạn có thấy tớ chạy nhanh không?"), (1, "Đá lấy mồ hôi thôi em"), (0, "Chị nói em à?")],
    &[(0, "Bug cũ cứ ám mãi"), (1, "Move on đi bạn"), (0, "Khó lắm, nó là lò vi sóng 😮‍💨")],
    &[(0, "Bạn là mỏ hỗn nhất nhóm đó"), (1, "Cảm ơn, tớ coi đó là lời khen"), (0, "Nói ít hiểu nhiều")],
    &[(0, "Ăm chã húi đâu rồi?"), (1, "Đang ngủ trưa đó bà chã hơm"), (0, "Dễ thương ghê 🥰")],
    &[(0, "Commit message của bạn ghi gì vậy?"), (1, "\"fix\""), (0, "Cổ điển, tôn trọng")],
    &[(0, "Tối nay ngủ sớm nha"), (1, "Dự án ma thứ hai trong ngày 😂")],
];

pub const SOLO: &[&str] = &[
    "Peak thật sự 😌",
    "Đang farm aura…",
    "Hôm nay manifest không có bug 🙏",
    "Hey Siri, tua về Chủ nhật",
    "Ủ tê rồi, deadline cứ tới đi",
    "Nói ít hiểu nhiều.",
    "Khá niche nha…",
    "Nhiệm vụ hệ thống: uống nước 💧",
    "Uống nước chưa bạn ơi?",
    "Lưng thẳng lên nào 🧘",
    "Code xong nhớ commit nha",
    "Hít thở sâu… 🌿",
];

pub const CLIMB_START: &[&str] = &["Leo lên coi sao!", "Nhiệm vụ hệ thống: chinh phục cửa sổ", "Chan đê! 🧗", "Lên đỉnh farm aura"];
pub const CLIMB_TOP: &[&str] = &["Lên được rồi! 🏔️", "View từ trên này peak thật", "Bá khí chưa?", "Hự… tới nơi!"];
pub const JUMP_UP: &[&str] = &["Hây da!", "Bật!", "Nhìn tớ nè!"];
pub const WALL_HANG: &[&str] = &["Cao quá… 😰", "Ai đỡ tớ với!", "Đang ngắm cảnh thôi 😎"];
pub const WINDOW_GONE: &[&str] = &["Ơ, nhà đâu rồi?!", "Á á á!", "Ai đóng cửa sổ vậy 😱"];
pub const WINDOW_SHAKE: &[&str] = &["Ê ê, động đất à?!", "Từ từ thôi!", "Lắc ghê quá 😵‍💫"];
pub const TRAVEL: &[&str] = &["Qua màn hình bên kia chơi!", "Đi phượt màn hình 🧳", "Bên kia có gì vui không ta?"];
pub const HIGH_FIVE: &[(&str, &str)] = &[
    ("Chan đê! ✋", "Đá giao hữu thôi mà em"),
    ("Đập tay cái!", "Peak! 🙌"),
    ("Bá khí ghê!", "Mai lên tuyển nhé em"),
];
pub const WAKE_UP: &[(&str, &str)] = &[
    ("Dậy đi, dự án ma chưa xong kìa!", "Hey Siri, tua về Chủ nhật… 😴"),
    ("Dậy code tiếp nào!", "Ủ tê rồi… 5 phút nữa"),
    ("Ê, Claude xong việc rồi đó!", "Hả? Thật hả?! 👀"),
];
pub const COMFORT: &[(&str, &str)] = &[
    ("Không sao chứ? 🫂", "Ủ tê rồi, ổn mà"),
    ("Đau không?", "Ferrari cũ vẫn là Ferrari 💪"),
    ("Thổi phù phù nè", "Cảm ơn nha 🥹"),
];
pub const TAG_START: &[(&str, &str)] = &[
    ("Đuổi bắt không?", "Chan đê! 🏃"),
    ("Bắt được tớ thì mai lên tuyển!", "Đá lấy mồ hôi thôi em"),
];
pub const TAG_CAUGHT: &[(&str, &str)] = &[("Bắt được rồi nhé! 😆", "Phản lưới nhà…"), ("Tóm được!", "Pha này phải check VAR!")];
pub const TAG_ESCAPED: &[(&str, &str)] = &[("Mệt quá, thôi… 😮‍💨", "Flop quá thì ghi tên anh vào"), ("Chạy nhanh thế!", "Bá khí mà 😎")];

pub const MEME_CHATS: &[Script] = &[
    &[(0, "[smug]Ê, nghe nói mày trưởng thành rồi?"), (1, "[cry]Ừ, trưởng thành trong đau khổ.")],
    &[(0, "[meh]Sao nay im lặng thế?"), (1, "[tired]Đang update nhân cách, đừng làm phiền.")],
    &[(0, "[angry]Mày biết gì mà nói?"), (1, "[smug]Không biết mới nói, biết rồi ai dám nói.")],
    &[(0, "[shock]Tự tin dữ vậy?"), (1, "[ok]Không tự tin thì ai tin mình?")],
    &[(0, "[meh]Mày có thấy mình hơi ảo tưởng không?"), (1, "[smug]Không, tao thấy tương lai đang bị đánh giá thấp.")],
    &[(0, "[meh]Có gì mà cười?"), (1, "[smug]Cười trước khi cuộc đời kịp tát.")],
    &[(0, "[meh]Mày nói chuyện vô tri thật."), (1, "[ok]Cảm ơn, tao đào tạo lâu năm đó.")],
    &[(0, "[angry]Thôi đừng flex nữa."), (1, "[smug]Có gì đâu, aura tự phát sáng thôi.")],
    &[(0, "[angry]Mày tưởng mày là ai?"), (1, "[smug]Nhân vật chính, còn mày là người đọc comment.")],
    &[(0, "[meh]Nói chuyện có lý chút được không?"), (1, "[ok]Được, nhưng hôm nay tao nghỉ phép phần lý trí.")],
    &[(0, "Ê, cái này có ổn không?"), (1, "[ok]HDPE thì ngon luôn."), (0, "[smug]Ngon thì triển, hỏi gì nữa?")],
    &[(0, "[shock]Sao mày biết nhiều thế?"), (1, "[smug]Kiến thức thì có hạn, hóng chuyện thì vô hạn.")],
    &[(0, "[love]Mày thấy outfit này sao?"), (1, "[ok]Peak đấy."), (0, "[meh]Peak thật hay peak xã giao?")],
    &[(0, "Có biết trend này không?"), (1, "[smug]Khá niche."), (0, "[meh]Niche mà cả TikTok biết?")],
    &[(0, "Nay có gì vui không?"), (1, "[ok]Chan đê."), (0, "[meh]Chan gì?"), (1, "[cry]Chan nước mắt vào mì gói.")],
    &[(0, "[shock]Sao trông mày bá khí thế?"), (1, "[smug]Farm aura cả tuần rồi.")],
    &[(0, "[smug]Còn nhớ người yêu cũ không?"), (1, "[meh]Không, dữ liệu đã xóa."), (0, "[smug]Thế sao vẫn vào xem story?"), (1, "[cry]Backup thôi.")],
    &[(0, "Mày đang làm gì?"), (1, "[love]Manifest sự giàu có."), (0, "[meh]Tiền đâu?"), (1, "[tired]Đang manifest tiếp.")],
    &[(0, "[shock]Sao chuyện gì mày cũng biết?"), (1, "[meh]Không biết thì dịch cabin cho tao.")],
    &[(0, "Mày ổn không?"), (1, "[ok]Ổn áp."), (0, "[meh]Thật không?"), (1, "[tired]Ổn trên giấy tờ.")],
    &[(0, "[smug]Có người yêu chưa?"), (1, "[meh]Chưa."), (0, "Sao không kiếm?"), (1, "[love]Đang chờ người ta kiếm mình.")],
    &[(0, "[shock]Người yêu cũ nhắn tin kìa."), (1, "[meh]Seen."), (0, "Không trả lời à?"), (1, "[smug]Di sản không cần khai quật.")],
    &[(0, "[smug]Mày thích người ta thật à?"), (1, "[love]Thật."), (0, "Thế sao không tỏ tình?"), (1, "[cry]Tao thích chứ tao có muốn mất tình bạn đâu.")],
    &[(0, "[love]Có nhớ tao không?"), (1, "Có."), (0, "[love]Nhớ nhiều không?"), (1, "[cry]Nhiều hơn số dư tài khoản.")],
    &[(0, "Sao chia tay?"), (1, "[meh]Không cùng tần số."), (0, "Thế ai đúng?"), (1, "[ok]Wifi nhà tao.")],
    &[(0, "Mày có gu không?"), (1, "[smug]Có."), (0, "Gu gì?"), (1, "[love]Người thích tao.")],
    &[(0, "Người yêu mày có đẹp không?"), (1, "[love]Đẹp."), (0, "[smug]Đâu?"), (1, "[tired]Trong tưởng tượng.")],
    &[(0, "Tao nghĩ mày nên move on."), (1, "[ok]Tao move on rồi."), (0, "[meh]Sao vẫn nhắc?"), (1, "[cry]Đi ngang ký ức thôi.")],
    &[(0, "[love]Yêu đi, đừng sợ."), (1, "[shock]Sợ chứ."), (0, "Sợ gì?"), (1, "[cry]Sợ yêu xong phải chia tiền ăn.")],
    &[(0, "[smug]Mày đang độc thân à?"), (1, "[tired]Không, tao đang trong mối quan hệ với deadline.")],
    &[(0, "Nay làm việc năng suất không?"), (1, "[ok]Có."), (0, "Làm được gì?"), (1, "[tired]Năng suất suy nghĩ về việc nghỉ.")],
    &[(0, "Code chạy chưa?"), (1, "[ok]Chạy rồi."), (0, "[smug]Test chưa?"), (1, "[cry]Đừng phá vỡ khoảnh khắc hạnh phúc.")],
    &[(0, "[angry]Sao bug nhiều vậy?"), (1, "[smug]Feature ẩn."), (0, "[shock]Ai yêu cầu?"), (1, "[ok]Vũ trụ.")],
    &[(0, "Lương tháng này sao rồi?"), (1, "[cry]Đang trong giai đoạn yêu xa."), (0, "Sao nữa?"), (1, "[cry]Công ty giữ, tao nhớ.")],
    &[(0, "Tối nay OT không?"), (1, "[angry]Không."), (0, "[smug]Chắc chưa?"), (1, "[bye]Tâm hồn đã logout.")],
    &[(0, "Mày có kế hoạch tương lai chưa?"), (1, "[ok]Có."), (0, "Là gì?"), (1, "[tired]Kiếm tiền để thực hiện kế hoạch khác.")],
    &[(0, "[angry]Sao chưa deploy?"), (1, "[smug]Đợi thời cơ."), (0, "Thời cơ nào?"), (1, "[cry]Thời cơ không có bug.")],
    &[(0, "AI giờ code giỏi nhỉ?"), (1, "[meh]Ừ."), (0, "[shock]Thế dev làm gì?"), (1, "[tired]Review xem AI phá đến đâu.")],
    &[(0, "[love]Cuối tuần đi chơi không?"), (1, "[smug]Có tiền không?"), (0, "[cry]Không."), (1, "[bye]Vậy đi ngủ.")],
    &[(0, "Mày làm vì đam mê à?"), (1, "[ok]Đúng."), (0, "Đam mê gì?"), (1, "[love]Đam mê nhận lương.")],
    &[(0, "Nếu được ước một điều, mày ước gì?"), (1, "[smug]Ước được ba điều.")],
    &[(0, "Mày có sợ ma không?"), (1, "[smug]Không."), (0, "Sao thế?"), (1, "[shock]Tao còn sợ hóa đơn hơn.")],
    &[(0, "[shock]Sao hôm nay mày đẹp trai thế?"), (1, "[smug]Do ánh sáng."), (0, "[meh]Đang ban đêm mà?"), (1, "[ok]Ánh sáng nội tâm.")],
    &[(0, "Mày có tin vào định mệnh không?"), (1, "[ok]Có."), (0, "Thế định mệnh của mày là gì?"), (1, "[cry]Hết tiền cuối tháng.")],
    &[(0, "[meh]Sao mày chưa ngủ?"), (1, "[tired]Đang suy nghĩ về cuộc đời."), (0, "Nghĩ ra chưa?"), (1, "[bye]Nghĩ ra là nên ngủ.")],
    &[(0, "Mày có mục tiêu sống không?"), (1, "[ok]Có."), (0, "Là gì?"), (1, "[tired]Sống sót qua hôm nay.")],
    &[(0, "[meh]Sao mày cứ nhìn điện thoại?"), (1, "[love]Đợi tin nhắn."), (0, "[smug]Ai nhắn?"), (1, "[love]Ngân hàng báo tiền về.")],
    &[(0, "Nếu cuộc đời là một trò chơi?"), (1, "[tired]Tao đang chơi chế độ khó."), (0, "Sao không đổi?"), (1, "[cry]Không có nút Skip.")],
    &[(0, "Mày thấy cuộc sống này thế nào?"), (1, "[smug]Khá niche."), (0, "[meh]Niche gì?"), (1, "[cry]Khổ mà không giống ai.")],
    &[(0, "Có bí quyết nào để thành công không?"), (1, "[ok]Có."), (0, "[love]Chia sẻ đi?"), (1, "[smug]Đầu tiên phải giàu đã.")],
];

pub const PANDA_SOLO: &[&str] = &[
    "[tired]Em vẫn còn trụ được…",
    "[meh]Liêm sỉ… ở đâu nhỉ?",
    "[smug]Quá tuyệt vời, quá nice sừ",
    "[bye]Mình đi ngủ đây, cáo từ!",
    "[ok]Okiiii",
    "[cry]Hông chơi nữa…",
    "[smug]Một gương mặt ngập tràn niềm tin và lẽ sống",
    "[shock]Não bộ đã từ chối hiểu điều này",
];
