import { DropdownOption } from "../../member-form/models/DropdownOptions";
import {
  CommunityCategoryNo,
  CommunityMemberCategory,
} from "@/src/services/api/dto/CommunityDTO";

type CommunityDropdownOption<T extends string> = Omit<
  DropdownOption,
  "value"
> & {
  value: T;
};

export const communityCategoryNoOptions: CommunityDropdownOption<CommunityCategoryNo>[] =
  Array.from({ length: 32 }, (_, index) => {
    const value = String(index + 1) as CommunityCategoryNo;
    return {
      labelEn: value,
      labelNp: value.replace(/\d/g, (digit) => String.fromCharCode(0x0966 + Number(digit))),
      value,
    };
  });

export const communityMemberCategoryOptions: CommunityDropdownOption<CommunityMemberCategory>[] =
  [
    {
      labelEn: "Reproductive Women",
      labelNp: "प्रजनन उमेरका महिला",
      value: "1",
    },
    {
      labelEn: "Pregnant Women",
      labelNp: "गर्भवती महिला",
      value: "2",
    },
    {
      labelEn: "Adolescent Girls",
      labelNp: "किशोरी",
      value: "3",
    },
    {
      labelEn: "Adolescent Boys",
      labelNp: "किशोर",
      value: "4",
    },
    {
      labelEn: "Men & Women (30+)",
      labelNp: "३० वर्ष वा माथिका पुरुष तथा महिला",
      value: "5",
    },
    {
      labelEn: "Caregiver/mother(under 5)",
      labelNp: "५ वर्षमुनिका बालबालिकाका हेरचाहकर्ता/आमा",
      value: "6",
    },
  ];
