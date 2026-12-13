import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../utils/id.util';


@Injectable()
export class ParseIdPipe implements PipeTransform<string, string> {
    transform(value: string): string {
        if (!ID_PATTERN.test(value)) {
            throw new BadRequestException(ID_INVALID_MESSAGE);
        }
        return value;
    }
}