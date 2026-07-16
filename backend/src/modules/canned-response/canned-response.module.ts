import { Module } from '@nestjs/common';
import { CannedResponseService } from './canned-response.service';
import { CannedResponseController } from './canned-response.controller';

@Module({
  controllers: [CannedResponseController],
  providers: [CannedResponseService],
  exports: [CannedResponseService],
})
export class CannedResponseModule {}
