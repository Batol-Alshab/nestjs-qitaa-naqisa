// import {
//   IsIn,
//   IsOptional,
//   IsString,
//   MaxLength,
// } from 'class-validator';

// import { CustomRequestStatus } from '../../../common/enums/custom-request-status.enum.js';

// export class UpdateRequestStatusDto {
//   @IsIn([
//     CustomRequestStatus.UNDER_REVIEW,
//     CustomRequestStatus.REJECTED,
//   ])
//   status: CustomRequestStatus;

//   @IsOptional()
//   @IsString()
//   @MaxLength(1000)
//   note?: string;
// }




import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { CustomRequestStatus } from '../../../common/enums/custom-request-status.enum.js';

export class UpdateRequestStatusDto {
  @IsEnum(CustomRequestStatus)
  status: CustomRequestStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
