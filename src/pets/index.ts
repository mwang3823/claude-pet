import type { Group, PetDef } from "../pet/types";
import type { Rig } from "../three/animator";
import { bird } from "../three/rigs/bird";
import { blob } from "../three/rigs/blob";
import { chubby } from "../three/rigs/chubby";
import { panda } from "../three/rigs/panda";
import { quadruped } from "../three/rigs/quadruped";
import { robot } from "../three/rigs/robot";

function def(
  id: string,
  name: string,
  group: Group,
  desc: string,
  lines: string[],
  build: () => Rig,
): PetDef {
  return { id, name, group, desc, lines, build };
}

export const GROUPS: { id: Group | "all"; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "cat", label: "Mèo" },
  { id: "dog", label: "Chó & Cáo" },
  { id: "bird", label: "Chim" },
  { id: "fantasy", label: "Fantasy" },
  { id: "robot", label: "Robot" },
];

export const PETS: PetDef[] = [
  def(
    "cat-orange",
    "Mèo Cam",
    "cat",
    "Lười biếng, thích ngủ trưa trên taskbar.",
    ["Meo~", "Cho tớ ăn cá đi!", "Gãi cằm tớ nè 😺", "Zzz… à không, tớ thức mà"],
    () => quadruped({ fur: "#f29b4b", belly: "#fde2c0", inner: "#f2899a", nose: "#e9657c", stripes: "#d9762c", ear: "pointy", tail: "thin", snout: "cat" }),
  ),
  def(
    "cat-black",
    "Mèo Mun",
    "cat",
    "Bí ẩn, mắt vàng, đi rón rén.",
    ["…meo.", "Tớ thấy bug ở dòng 42 đó", "Đừng nhìn tớ 👀", "Bóng tối là bạn"],
    () => quadruped({ fur: "#3b3547", belly: "#f1ecf7", inner: "#c87a96", nose: "#e58aa6", eye: "#ffd23f", socks: "#f1ecf7", outline: "#15111c", ear: "pointy", tail: "thin", snout: "cat" }),
  ),
  def(
    "cat-gray",
    "Mèo Mướp",
    "cat",
    "Tò mò, hay đuổi theo con trỏ chuột.",
    ["Con chuột đâu rồi?", "Meooo!", "Bắt được rồi! …à chưa", "Chơi với tớ đi"],
    () => quadruped({ fur: "#a9a6b8", belly: "#ecebf3", inner: "#f0a2b4", nose: "#d9758f", stripes: "#6f6b80", ear: "pointy", tail: "thin", snout: "cat" }),
  ),
  def(
    "fox",
    "Cáo Lửa",
    "dog",
    "Lanh lợi, chạy rất nhanh.",
    ["Hehe, tớ nhanh hơn cậu!", "Đuôi tớ đẹp không?", "Tớ đánh hơi thấy deadline", "Commit chưa đó?"],
    () => quadruped({ fur: "#f07a32", belly: "#fff3e6", inner: "#4a2a2a", nose: "#2b1d2e", tailTip: "#fff3e6", socks: "#4a2a2a", ear: "tall", tail: "bushy", snout: "fox" }),
  ),
  def(
    "shiba",
    "Shiba",
    "dog",
    "Vui vẻ, đuôi cuộn tròn, cực trung thành.",
    ["Gâu! 🐕", "Such code, very wow", "Đi dạo không?", "Tớ canh code cho cậu"],
    () => quadruped({ fur: "#e8a15a", belly: "#fff1dd", inner: "#f7d4b0", nose: "#2b1d2e", ear: "pointy", tail: "curl", snout: "dog" }),
  ),
  def(
    "corgi",
    "Corgi",
    "dog",
    "Chân ngắn, mông tròn, năng lượng vô hạn.",
    ["Chân ngắn nhưng chạy nhanh!", "Gâu gâu!", "Bánh mì đâu?", "Lắc mông nè 🍑"],
    () => quadruped({ fur: "#f0a04b", belly: "#ffffff", inner: "#f7c9a0", nose: "#2b1d2e", socks: "#ffffff", legLen: 0.2, ear: "tall", tail: "stub", snout: "dog" }),
  ),
  def(
    "pup",
    "Cún Bông",
    "dog",
    "Tai cụp, hiền lành, thích được xoa đầu.",
    ["Xoa đầu tớ đi 🥺", "Gâu?", "Tớ ngoan mà", "Ném bóng đi!"],
    () => quadruped({ fur: "#f6efe6", belly: "#ffffff", inner: "#f2b8c6", nose: "#2b1d2e", earColor: "#9c6b4e", ear: "floppy", tail: "thin", snout: "dog" }),
  ),
  def(
    "penguin",
    "Cánh Cụt",
    "bird",
    "Đi lạch bạch, mê nước đá.",
    ["Lạch bạch~", "Lạnh quá 🧊", "Tớ không bay được đâu", "Cá đâu cá đâu?"],
    () => bird({ type: "penguin", body: "#2f3a56", belly: "#f5f7fb", beak: "#ffb347", feet: "#ffb347" }),
  ),
  def(
    "duck",
    "Vịt Vàng",
    "bird",
    "Vịt cao su biết debug.",
    ["Quạc!", "Giải thích code cho tớ nghe đi", "Rubber duck debugging 🦆", "Quạc quạc?"],
    () => bird({ type: "duck", body: "#ffd447", belly: "#fff1a8", beak: "#ff9a3c", feet: "#ff9a3c" }),
  ),
  def(
    "dragon",
    "Rồng Con",
    "fantasy",
    "Rồng nhỏ có cánh, phun lửa… ra hơi ấm.",
    ["Rawr! 🔥", "Tớ sẽ đốt sạch bug", "Cánh tớ chưa đủ lớn để bay", "Vàng đâu?"],
    () => quadruped({ fur: "#5cc28a", belly: "#f3e7a6", inner: "#f3e7a6", nose: "#2b1d2e", wings: "#3f9a6b", ear: "horn", tail: "spike", snout: "dog" }),
  ),
  def(
    "slime-mint",
    "Slime Bạc Hà",
    "fantasy",
    "Nhún nhảy, mát lạnh, dính dính.",
    ["Bloop!", "Tớ mềm lắm", "Nhún nhún~", "Ăn được bug không?"],
    () => blob({ type: "slime", body: "#5fe0b0", light: "#b6f7de" }),
  ),
  def(
    "slime-berry",
    "Slime Dâu",
    "fantasy",
    "Ngọt ngào và hơi nóng tính.",
    ["Bloop bloop!", "Đừng chọc tớ!", "Tớ vị dâu 🍓", "Hihi"],
    () => blob({ type: "slime", body: "#ff7aa8", light: "#ffc2d8" }),
  ),
  def(
    "banh-bao",
    "Bánh Bao Xanh",
    "fantasy",
    "Tròn ủm, mặt lố, chạy thì lăn lông lốc.",
    ["Ủa alo? 🤨", "Bóp bụng tớ làm gì!", "Lăn đi đâu đây ta~", "Hehehe 😝", "Đói… cho miếng bánh bao"],
    () => chubby({ body: "#8fb59a", belly: "#dfeccf", sprout: "#7ccf6a", nose: "#e88a9a" }),
  ),
  def(
    "panda",
    "Gấu Trúc Meme",
    "fantasy",
    "Mặt lầy, nhiều biểu cảm, cà khịa không trượt phát nào.",
    [
      "[bye]Cáo từ!",
      "[ok]Có lý ghê!",
      "[tired]Em vẫn còn trụ được!",
      "[meh]Coi như tớ xin cậu",
      "[smug]Hay lắm, hay lắm",
      "[meh]Não bộ đã từ chối hiểu điều này",
      "[angry]Lần sau còn dám không?",
      "[ok]Okiiii 👌",
      "[smug]Mặt dày ế lệ",
      "[cry]Đã xem không rep, đồ tàn nhẫn",
      "[love]Đừng nói nữa, em iu anh!!!",
      "[shock]Sao tôi chịu nổi cú sốc này",
      "[smug]Tớ đẹp chứ tớ không điên",
      "[meh]Không hiểu, tạm biệt",
      "[cry]Thành phố này lại thêm một người tổn thương",
      "[angry]Cậu thử nói lại lần nữa xem",
      "[shock]Điêu dân!",
      "[ok]Ố kề bấy bì",
      "[cry]Bị thương tôi mang, trời xanh không thấu nổi",
      "[smug]Ở đây chúng tôi không làm thế",
    ],
    () => panda({ fur: "#fbfaf7", dark: "#26222c" }),
  ),
  def(
    "ghost",
    "Ma Bông",
    "fantasy",
    "Hồn ma thân thiện, bay lơ lửng.",
    ["Boo! 👻", "Đừng sợ, tớ hiền mà", "Tớ đi xuyên cửa sổ được", "Uuuu~"],
    () => blob({ type: "ghost", body: "#eef0ff", light: "#ffffff", outline: "#5b5a8a" }),
  ),
  def(
    "robot",
    "Bíp Bíp",
    "robot",
    "Robot trợ lí, mắt phát sáng.",
    ["Bíp bíp!", "Đang xử lí… 99%", "Đã phát hiện con người", "Sạc pin cho tớ ⚡"],
    () => robot({ metal: "#b9c4d6", screen: "#1d2433", glow: "#5ff2ff" }),
  ),
];

export function findPet(id: string): PetDef {
  return PETS.find((p) => p.id === id) ?? PETS[0];
}
